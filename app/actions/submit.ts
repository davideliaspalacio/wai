"use server";

import { IntakeSchema, TripBriefSchema, type TripBrief } from "@/lib/schema";
import { deriveTier, usableBudgetUSD } from "@/lib/logic/budget";
import { qualify } from "@/lib/logic/qualify";
import { reviewTraveler } from "@/lib/ai/review";
import { saveLead, leadFromBrief } from "@/lib/leads";
import { notifyBrief } from "@/lib/notify";

export type SubmitResult =
  | { ok: true; id: string; qualified: boolean }
  | { ok: false; error: string };

/**
 * Submit path (spec §5.5, §6, §9):
 *   1. re-validate the incoming payload with Zod (independent of the client)
 *   2. derive the budget tier server-side
 *   3. score qualification
 *   4. validate the full brief against TripBriefSchema
 *   5. persist + notify (both no-op safely without credentials)
 */
export async function submitBrief(input: unknown): Promise<SubmitResult> {
  const parsed = IntakeSchema.safeParse(input);
  if (!parsed.success) {
    console.warn("[submit] intake failed validation", parsed.error.issues);
    return { ok: false, error: "validation" };
  }
  const intake = parsed.data;

  const nights = intake.duration.nights;
  const usableUSD = usableBudgetUSD(intake.budget, intake.destinations.selected);
  const tier = deriveTier(usableUSD, nights);

  const now = new Date();
  const base: TripBrief = {
    id: crypto.randomUUID(),
    createdAt: now.toISOString(),
    when: intake.when,
    duration: intake.duration,
    destinations: intake.destinations,
    budget: { ...intake.budget, tier },
    pace: intake.pace,
    accommodation: intake.accommodation,
    activities: intake.activities,
    contact: intake.contact,
    qualification: { qualified: false, reasons: [], score: 0 },
  };
  const brief: TripBrief = { ...base, qualification: qualify(base, now) };

  // Independent full-brief validation on the server (spec §9 acceptance).
  const check = TripBriefSchema.safeParse(brief);
  if (!check.success) {
    console.error("[submit] brief failed TripBriefSchema", check.error.issues);
    return { ok: false, error: "brief_invalid" };
  }

  // AI enrichment (no-ops without a gateway key) — never blocks the lead.
  const review = await reviewTraveler(check.data);

  try {
    await saveLead(leadFromBrief(check.data, review));
    await notifyBrief(check.data, review);
  } catch (err) {
    // A delivery hiccup shouldn't cost the lead — log and still succeed.
    console.error("[submit] persist/notify error", err);
  }

  return { ok: true, id: brief.id, qualified: brief.qualification.qualified };
}
