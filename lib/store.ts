"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import {
  WhenSchema,
  DurationSchema,
  DestinationsSchema,
  BudgetInputSchema,
  PaceEnum,
  AccommodationSchema,
  ActivitiesSchema,
  type When,
  type Duration,
  type Destinations,
  type BudgetInput,
  type Pace,
  type Accommodation,
  type Activities,
  type Contact,
  type IntakeDraft,
} from "./schema";
import { STEP_SLUGS, type StepSlug } from "./steps";

type IntakeStore = {
  draft: IntakeDraft;
  hydrated: boolean;

  setWhen: (v: When) => void;
  setDuration: (v: Duration) => void;
  setDestinations: (v: Destinations) => void;
  setBudget: (v: BudgetInput) => void;
  setPace: (v: Pace) => void;
  setAccommodation: (v: Accommodation) => void;
  setActivities: (v: Activities) => void;
  setContact: (v: Contact) => void;
  reset: () => void;
};

// SSR-safe storage: sessionStorage only exists in the browser.
const safeSessionStorage = createJSONStorage(() =>
  typeof window !== "undefined"
    ? window.sessionStorage
    : {
        getItem: () => null,
        setItem: () => {},
        removeItem: () => {},
      },
);

export const useIntake = create<IntakeStore>()(
  persist(
    (set) => ({
      draft: {},
      hydrated: false,

      setWhen: (when) => set((s) => ({ draft: { ...s.draft, when } })),
      setDuration: (duration) =>
        set((s) => ({ draft: { ...s.draft, duration } })),
      setDestinations: (destinations) =>
        set((s) => ({ draft: { ...s.draft, destinations } })),
      setBudget: (budget) => set((s) => ({ draft: { ...s.draft, budget } })),
      setPace: (pace) => set((s) => ({ draft: { ...s.draft, pace } })),
      setAccommodation: (accommodation) =>
        set((s) => ({ draft: { ...s.draft, accommodation } })),
      setActivities: (activities) =>
        set((s) => ({ draft: { ...s.draft, activities } })),
      setContact: (contact) => set((s) => ({ draft: { ...s.draft, contact } })),
      reset: () => set({ draft: {} }),
    }),
    {
      name: "trip-intake-draft",
      storage: safeSessionStorage,
      // Persist only the answers, never the hydration flag.
      partialize: (s) => ({ draft: s.draft }),
      onRehydrateStorage: () => (state) => {
        if (state) state.hydrated = true;
      },
    },
  ),
);

/* ------------------------------------------------------------------ *
 * Completion logic — drives the route guard and the rail.
 * A step is "complete" when its draft slice validates. Steps 1–6 must
 * be complete to reach a later step; step 7 collects contact inline.
 * ------------------------------------------------------------------ */

export function stepComplete(draft: IntakeDraft, slug: StepSlug): boolean {
  switch (slug) {
    case "when":
      return WhenSchema.safeParse(draft.when).success;
    case "duration":
      return DurationSchema.safeParse(draft.duration).success;
    case "destinations":
      return DestinationsSchema.safeParse(draft.destinations).success;
    case "budget":
      return BudgetInputSchema.safeParse(draft.budget).success;
    case "pace":
      return PaceEnum.safeParse(draft.pace).success;
    case "accommodation":
      return AccommodationSchema.safeParse(draft.accommodation).success;
    case "activities":
      return ActivitiesSchema.safeParse(draft.activities).success;
  }
}

/** Earliest step the user still needs to answer (the furthest they may go). */
export function firstIncompleteSlug(draft: IntakeDraft): StepSlug {
  for (const slug of STEP_SLUGS) {
    if (!stepComplete(draft, slug)) return slug;
  }
  return STEP_SLUGS[STEP_SLUGS.length - 1];
}

/** May the user view `target`? Only if every earlier step is complete. */
export function canAccess(draft: IntakeDraft, target: StepSlug): boolean {
  const targetIndex = STEP_SLUGS.indexOf(target);
  for (let i = 0; i < targetIndex; i++) {
    if (!stepComplete(draft, STEP_SLUGS[i])) return false;
  }
  return true;
}
