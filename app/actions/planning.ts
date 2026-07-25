"use server";

import { revalidatePath } from "next/cache";
import { getLead, updateLeadPlanning, updateLeadPrepNotes } from "@/lib/leads";
import { generateTripPrepNotes, type TripPrepNotes } from "@/lib/ai/prepNotes";
import { CHECKLIST_KEYS, ChecklistStatusEnum, type ChecklistKey, type ChecklistStatus } from "@/lib/planning";

export type MarkResult = { ok: true } | { ok: false; error: string };

/** Set a single checklist item's status from the planning hub UI. */
export async function markChecklistItem(
  leadId: string,
  key: ChecklistKey,
  status: ChecklistStatus,
): Promise<MarkResult> {
  if (!CHECKLIST_KEYS.includes(key) || !ChecklistStatusEnum.safeParse(status).success) {
    return { ok: false, error: "invalid" };
  }
  const updated = await updateLeadPlanning(leadId, key, status);
  if (!updated) return { ok: false, error: "not_found" };
  revalidatePath(`/trip/${leadId}`);
  return { ok: true };
}

/** Compute prep notes once and cache them; later visits reuse the cached value. */
export async function getOrCreatePrepNotes(leadId: string): Promise<TripPrepNotes | null> {
  const lead = await getLead(leadId);
  if (!lead) return null;
  if (lead.prepNotes) return lead.prepNotes;

  const notes = await generateTripPrepNotes(lead.brief);
  if (!notes) return null;
  await updateLeadPrepNotes(leadId, notes);
  return notes;
}
