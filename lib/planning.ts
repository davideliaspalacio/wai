import { z } from "zod";

/**
 * The trip-prep checklist shown on the planning hub (/trip/[id]). Bookable
 * items (flights/hotels/car) go todo → booked when the traveler confirms they
 * booked externally (we don't process payments). Prep items (visa/vaccines/
 * insurance) go todo → done, or → skipped when not applicable to them.
 */
export const ChecklistStatusEnum = z.enum(["todo", "booked", "done", "skipped"]);
export type ChecklistStatus = z.infer<typeof ChecklistStatusEnum>;

export const CHECKLIST_KEYS = [
  "flights",
  "hotels",
  "car",
  "visa",
  "vaccines",
  "insurance",
] as const;
export type ChecklistKey = (typeof CHECKLIST_KEYS)[number];

export const PlanningChecklistSchema = z.object({
  flights: ChecklistStatusEnum,
  hotels: ChecklistStatusEnum,
  car: ChecklistStatusEnum,
  visa: ChecklistStatusEnum,
  vaccines: ChecklistStatusEnum,
  insurance: ChecklistStatusEnum,
});
export type PlanningChecklist = z.infer<typeof PlanningChecklistSchema>;

export function defaultPlanning(): PlanningChecklist {
  return {
    flights: "todo",
    hotels: "todo",
    car: "todo",
    visa: "todo",
    vaccines: "todo",
    insurance: "todo",
  };
}

/** "booked" and "done" both count as handled; "skipped" also counts (it's resolved). */
function isHandled(status: ChecklistStatus): boolean {
  return status !== "todo";
}

export type ChecklistMeta = {
  key: ChecklistKey;
  label: string;
  kind: "book" | "prep";
  icon: string;
  doneLabel: string; // verb shown once handled, e.g. "Booked" / "Done" / "Not needed"
};

export const CHECKLIST_META: Record<ChecklistKey, ChecklistMeta> = {
  flights: { key: "flights", label: "Flights", kind: "book", icon: "✈", doneLabel: "Booked" },
  hotels: { key: "hotels", label: "Hotels", kind: "book", icon: "▤", doneLabel: "Booked" },
  car: { key: "car", label: "Car rental", kind: "book", icon: "▧", doneLabel: "Booked" },
  visa: { key: "visa", label: "Visa", kind: "prep", icon: "▣", doneLabel: "Handled" },
  vaccines: { key: "vaccines", label: "Vaccines & health", kind: "prep", icon: "✚", doneLabel: "Handled" },
  insurance: { key: "insurance", label: "Travel insurance", kind: "prep", icon: "◈", doneLabel: "Handled" },
};

export function planningProgress(planning: PlanningChecklist): {
  done: number;
  total: number;
  percent: number;
  remaining: ChecklistKey[];
} {
  const total = CHECKLIST_KEYS.length;
  const doneKeys = CHECKLIST_KEYS.filter((k) => isHandled(planning[k]));
  const remaining = CHECKLIST_KEYS.filter((k) => !isHandled(planning[k]));
  return {
    done: doneKeys.length,
    total,
    percent: Math.round((doneKeys.length / total) * 100),
    remaining,
  };
}
