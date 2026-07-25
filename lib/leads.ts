import { promises as fs } from "fs";
import path from "path";
import { createClient } from "@supabase/supabase-js";
import type { TripBrief, Contact } from "./schema";
import type { TravelerReview } from "./ai/review";

export type StoredLead = {
  id: string;
  createdAt: string;
  name: string;
  email: string;
  qualified: boolean;
  score: number;
  brief: TripBrief;
  review: TravelerReview | null;
};

export function leadFromBrief(brief: TripBrief, review: TravelerReview | null): StoredLead {
  return {
    id: brief.id,
    createdAt: brief.createdAt,
    name: brief.contact?.name ?? "Guest",
    email: brief.contact?.email ?? "",
    qualified: brief.qualification.qualified,
    score: brief.qualification.score,
    brief,
    review,
  };
}

/* ----------------------------- Supabase ----------------------------- */

function supabase() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

/* -------------------------- local dev store ------------------------- */
// A JSON file so leads persist and the admin works without any infra.
// Not used on Vercel (read-only fs) — configure Supabase for production.

function leadsFile() {
  return process.env.LEADS_FILE || path.join(process.cwd(), ".data", "leads.json");
}

async function readLocal(): Promise<StoredLead[]> {
  try {
    const raw = await fs.readFile(leadsFile(), "utf8");
    return JSON.parse(raw) as StoredLead[];
  } catch {
    return [];
  }
}

async function writeLocal(leads: StoredLead[]): Promise<void> {
  const file = leadsFile();
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, JSON.stringify(leads, null, 2), "utf8");
}

/* ------------------------------ public ------------------------------ */

export async function saveLead(lead: StoredLead): Promise<void> {
  const sb = supabase();
  if (sb) {
    const { error } = await sb.from("submissions").insert({
      id: lead.id,
      created_at: lead.createdAt,
      name: lead.name,
      email: lead.email,
      qualified: lead.qualified,
      score: lead.score,
      brief: lead.brief,
      review: lead.review,
    });
    if (error) throw error;
    return;
  }
  // dev fallback
  const all = await readLocal();
  all.push(lead);
  await writeLocal(all);
  console.log(`[leads] stored ${lead.id} to local file (Supabase not configured)`);
}

export async function listLeads(): Promise<StoredLead[]> {
  const sb = supabase();
  if (sb) {
    const { data, error } = await sb
      .from("submissions")
      .select("id, created_at, name, email, qualified, score, brief, review")
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) throw error;
    return (data ?? []).map((r) => ({
      id: r.id,
      createdAt: r.created_at,
      name: r.name,
      email: r.email,
      qualified: r.qualified,
      score: r.score,
      brief: r.brief as TripBrief,
      review: (r.review as TravelerReview | null) ?? null,
    }));
  }
  const all = await readLocal();
  return all.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export async function getLead(id: string): Promise<StoredLead | null> {
  const sb = supabase();
  if (sb) {
    const { data, error } = await sb
      .from("submissions")
      .select("id, created_at, name, email, qualified, score, brief, review")
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return {
      id: data.id,
      createdAt: data.created_at,
      name: data.name,
      email: data.email,
      qualified: data.qualified,
      score: data.score,
      brief: data.brief as TripBrief,
      review: (data.review as TravelerReview | null) ?? null,
    };
  }
  const all = await readLocal();
  return all.find((l) => l.id === id) ?? null;
}

/** Attach (or update) contact on an existing lead — captured after the profile. */
export async function updateLeadContact(id: string, contact: Contact): Promise<StoredLead | null> {
  const sb = supabase();
  if (sb) {
    const existing = await getLead(id);
    if (!existing) return null;
    const brief = { ...existing.brief, contact };
    const { error } = await sb
      .from("submissions")
      .update({ name: contact.name, email: contact.email, brief })
      .eq("id", id);
    if (error) throw error;
    return { ...existing, name: contact.name, email: contact.email, brief };
  }
  const all = await readLocal();
  const idx = all.findIndex((l) => l.id === id);
  if (idx < 0) return null;
  all[idx] = {
    ...all[idx],
    name: contact.name,
    email: contact.email,
    brief: { ...all[idx].brief, contact },
  };
  await writeLocal(all);
  return all[idx];
}

export function leadsBackend(): "supabase" | "local" {
  return supabase() ? "supabase" : "local";
}
