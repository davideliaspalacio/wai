// Single source of truth for the seven-step flow (spec §5).
// Order is fixed; every consumer (rail, route guard, store) reads it here.

export const STEP_SLUGS = [
  "when",
  "duration",
  "destinations",
  "budget",
  "pace",
  "accommodation",
  "activities",
] as const;

export type StepSlug = (typeof STEP_SLUGS)[number];

export type StepMeta = {
  slug: StepSlug;
  index: number; // 1-based, used in the mono step counter
  /** The draft key this step is responsible for filling. */
  key: StepSlug;
  /** Button copy names the outcome, never "Next" (spec §7 copy rules). */
  cta: string;
};

export const STEPS: StepMeta[] = STEP_SLUGS.map((slug, i) => ({
  slug,
  index: i + 1,
  key: slug,
  cta: {
    when: "Set how long",
    duration: "Choose destinations",
    destinations: "Set the budget",
    budget: "Choose a pace",
    pace: "Pick where you'll stay",
    accommodation: "Choose what to do",
    activities: "See my travel profile",
  }[slug],
}));

export const TOTAL_STEPS = STEPS.length;

export function stepBySlug(slug: string): StepMeta | undefined {
  return STEPS.find((s) => s.slug === slug);
}

export function nextStep(slug: StepSlug): StepMeta | undefined {
  const i = STEP_SLUGS.indexOf(slug);
  return STEPS[i + 1];
}

export function prevStep(slug: StepSlug): StepMeta | undefined {
  const i = STEP_SLUGS.indexOf(slug);
  return i > 0 ? STEPS[i - 1] : undefined;
}
