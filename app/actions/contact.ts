"use server";

import { ContactSchema } from "@/lib/schema";
import { updateLeadContact } from "@/lib/leads";
import { notifyBrief } from "@/lib/notify";

export type AddContactResult = { ok: true } | { ok: false; error: string };

/**
 * Attach contact to a lead after they've seen their profile (value-first).
 * This is when the lead becomes contactable, so the ops notification fires here.
 */
export async function addContact(id: string, input: unknown): Promise<AddContactResult> {
  const parsed = ContactSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "validation" };

  const updated = await updateLeadContact(id, parsed.data);
  if (!updated) return { ok: false, error: "not_found" };

  try {
    await notifyBrief(updated.brief, updated.review);
  } catch (err) {
    console.error("[contact] notify failed", err);
  }
  return { ok: true };
}
