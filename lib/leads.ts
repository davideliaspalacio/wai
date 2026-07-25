import { promises as fs } from "fs";
import path from "path";
import { createClient } from "@supabase/supabase-js";
import type { TripBrief, Contact } from "./schema";
import type { TravelerReview } from "./ai/review";
import type { TripPrepNotes } from "./ai/prepNotes";
import {
  type PlanningChecklist,
  type ChecklistKey,
  type ChecklistStatus,
  defaultPlanning,
} from "./planning";

export type StoredLead = {
  id: string;
  createdAt: string;
  name: string;
  email: string;
  qualified: boolean;
  score: number;
  brief: TripBrief;
  review: TravelerReview | null;
  planning: PlanningChecklist;
  prepNotes: TripPrepNotes | null;
};

/** Backfills leads written before `planning`/`prepNotes` existed. */
function withDefaults(lead: Omit<StoredLead, "planning" | "prepNotes"> & Partial<Pick<StoredLead, "planning" | "prepNotes">>): StoredLead {
  return {
    ...lead,
    planning: lead.planning ?? defaultPlanning(),
    prepNotes: lead.prepNotes ?? null,
  };
}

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
    planning: defaultPlanning(),
    prepNotes: null,
  };
}

/* ----------------------------- Supabase ----------------------------- */

function supabase() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

const SUPABASE_COLUMNS = "id, created_at, name, email, qualified, score, brief, review, planning, prep_notes";

function rowToLead(r: Record<string, unknown>): StoredLead {
  return withDefaults({
    id: r.id as string,
    createdAt: r.created_at as string,
    name: r.name as string,
    email: r.email as string,
    qualified: r.qualified as boolean,
    score: r.score as number,
    brief: r.brief as TripBrief,
    review: (r.review as TravelerReview | null) ?? null,
    planning: (r.planning as PlanningChecklist | null) ?? undefined,
    prepNotes: (r.prep_notes as TripPrepNotes | null) ?? undefined,
  });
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
    const parsed = JSON.parse(raw) as StoredLead[];
    return parsed.map(withDefaults);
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
      planning: lead.planning,
      prep_notes: lead.prepNotes,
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
      .select(SUPABASE_COLUMNS)
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) throw error;
    return (data ?? []).map((r) => rowToLead(r as Record<string, unknown>));
  }
  const all = await readLocal();
  return all.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export async function getLead(id: string): Promise<StoredLead | null> {
  const sb = supabase();
  if (sb) {
    const { data, error } = await sb
      .from("submissions")
      .select(SUPABASE_COLUMNS)
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return rowToLead(data as Record<string, unknown>);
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

/** Set a single checklist item's status (spec: mark flights booked, visa handled, etc.). */
export async function updateLeadPlanning(
  id: string,
  key: ChecklistKey,
  status: ChecklistStatus,
): Promise<StoredLead | null> {
  const sb = supabase();
  if (sb) {
    const existing = await getLead(id);
    if (!existing) return null;
    const planning = { ...existing.planning, [key]: status };
    const { error } = await sb.from("submissions").update({ planning }).eq("id", id);
    if (error) throw error;
    return { ...existing, planning };
  }
  const all = await readLocal();
  const idx = all.findIndex((l) => l.id === id);
  if (idx < 0) return null;
  all[idx] = { ...all[idx], planning: { ...all[idx].planning, [key]: status } };
  await writeLocal(all);
  return all[idx];
}

/** Cache AI-generated prep notes so they're computed once per lead. */
export async function updateLeadPrepNotes(id: string, notes: TripPrepNotes): Promise<StoredLead | null> {
  const sb = supabase();
  if (sb) {
    const existing = await getLead(id);
    if (!existing) return null;
    const { error } = await sb.from("submissions").update({ prep_notes: notes }).eq("id", id);
    if (error) throw error;
    return { ...existing, prepNotes: notes };
  }
  const all = await readLocal();
  const idx = all.findIndex((l) => l.id === id);
  if (idx < 0) return null;
  all[idx] = { ...all[idx], prepNotes: notes };
  await writeLocal(all);
  return all[idx];
}

export function leadsBackend(): "supabase" | "local" {
  return supabase() ? "supabase" : "local";
}
