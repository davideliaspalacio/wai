import { z } from "zod";

/* ------------------------------------------------------------------ *
 * Primitive enums — canonical string unions live here and are reused
 * by the catalog (lib/data/*) and the logic modules (lib/logic/*).
 * ------------------------------------------------------------------ */

export type Month = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
export const MONTHS: Month[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export const SeasonScoreEnum = z.enum([
  "ideal",
  "good",
  "shoulder",
  "avoid",
]);
export type SeasonScore = z.infer<typeof SeasonScoreEnum>;

export const BudgetTierEnum = z.enum([
  "lean",
  "comfort",
  "elevated",
  "luxury",
]);
export type BudgetTier = z.infer<typeof BudgetTierEnum>;

export const CurrencyEnum = z.enum(["USD", "EUR", "GBP"]);
export type Currency = z.infer<typeof CurrencyEnum>;

export const PaceEnum = z.enum(["slow", "balanced", "packed"]);
export type Pace = z.infer<typeof PaceEnum>;

export const AccommodationTypeEnum = z.enum([
  "hostel",
  "guesthouse",
  "apartment",
  "boutique",
  "hotel",
  "lodge",
  "resort",
  "villa",
]);
export type AccommodationType = z.infer<typeof AccommodationTypeEnum>;

export const AccommodationPriorityEnum = z.enum([
  "location",
  "comfort",
  "character",
  "value",
]);
export type AccommodationPriority = z.infer<typeof AccommodationPriorityEnum>;

export const ActivityCategoryEnum = z.enum([
  "culture",
  "food_wine",
  "history",
  "art",
  "nature",
  "wildlife",
  "beach",
  "adventure",
  "nightlife",
  "wellness",
  "scenic",
  "shopping",
]);
export type ActivityCategory = z.infer<typeof ActivityCategoryEnum>;

/* ------------------------------------------------------------------ *
 * Per-step schemas (spec §5). Each is validated independently on the
 * client before advancing, and re-validated as part of the full brief
 * on the server.
 * ------------------------------------------------------------------ */

// Step 1 — When
export const WhenModeEnum = z.enum(["exact", "month", "flexible"]);
export type WhenMode = z.infer<typeof WhenModeEnum>;

export const WhenSchema = z
  .object({
    mode: WhenModeEnum,
    startDate: z.string().optional(), // ISO yyyy-mm-dd, mode = exact
    endDate: z.string().optional(),
    months: z.array(z.number().int().min(1).max(12)).max(12).optional(), // mode = month
    year: z.number().int().min(2024).max(2100).optional(),
  })
  .refine((v) => v.mode !== "exact" || (!!v.startDate && !!v.endDate), {
    message: "Add both a start and end date.",
    path: ["startDate"],
  })
  .refine(
    (v) =>
      v.mode !== "exact" ||
      !v.startDate ||
      !v.endDate ||
      v.startDate <= v.endDate,
    { message: "The end date can't be before the start.", path: ["endDate"] },
  )
  .refine((v) => v.mode !== "month" || (v.months?.length ?? 0) >= 1, {
    message: "Pick at least one month that could work.",
    path: ["months"],
  });
export type When = z.infer<typeof WhenSchema>;

// Step 2 — How long
export const DurationSchema = z.object({
  nights: z.number().int().min(3).max(60),
  flexibility: z.enum(["fixed", "plus_minus_3", "open"]),
});
export type Duration = z.infer<typeof DurationSchema>;

// Step 3 — Countries and places
export const DestinationsSchema = z
  .object({
    selected: z.array(z.string()).max(12), // destination slugs, ordered
    openToSuggestions: z.boolean(),
  })
  .refine((v) => v.openToSuggestions || v.selected.length >= 1, {
    message: "Pick at least one place, or ask us to suggest.",
    path: ["selected"],
  });
export type Destinations = z.infer<typeof DestinationsSchema>;

// Step 4 — Budget (client sends this; tier is derived server-side)
export const BudgetInputSchema = z.object({
  perPerson: z.number().positive().max(1_000_000),
  currency: CurrencyEnum,
  travelers: z.number().int().min(1).max(20),
  includesFlights: z.boolean(),
  origin: z.string().optional(), // IATA code — where they're flying from
});
export type BudgetInput = z.infer<typeof BudgetInputSchema>;

// Full budget on the brief includes the derived tier.
export const BudgetSchema = BudgetInputSchema.extend({
  tier: BudgetTierEnum,
});
export type Budget = z.infer<typeof BudgetSchema>;

// Step 5 — Pace
export const PaceStepSchema = PaceEnum;

// Step 6 — Accommodation
export const AccommodationSchema = z.object({
  types: z.array(AccommodationTypeEnum).min(1).max(8),
  priority: AccommodationPriorityEnum,
});
export type Accommodation = z.infer<typeof AccommodationSchema>;

// Step 7 — Activities
const freeTextEntry = z.string().trim().min(1).max(140);
export const ActivitiesSchema = z.object({
  categories: z.array(ActivityCategoryEnum).max(12),
  mustDo: z.array(freeTextEntry).max(3),
  avoid: z.array(freeTextEntry).max(3),
});
export type Activities = z.infer<typeof ActivitiesSchema>;

// Contact (captured at the end of step 7)
export const ContactSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email(),
  phone: z.string().trim().max(40).optional(),
});
export type Contact = z.infer<typeof ContactSchema>;

// Qualification (computed server-side, spec §6)
export const QualificationSchema = z.object({
  qualified: z.boolean(),
  reasons: z.array(z.string()),
  score: z.number(),
});
export type Qualification = z.infer<typeof QualificationSchema>;

/* ------------------------------------------------------------------ *
 * Composite payloads
 * ------------------------------------------------------------------ */

/** Exactly what the client submits to the server action. Contact is optional —
 * the flow shows the profile first and captures contact afterward (value-first). */
export const IntakeSchema = z.object({
  when: WhenSchema,
  duration: DurationSchema,
  destinations: DestinationsSchema,
  budget: BudgetInputSchema,
  pace: PaceEnum,
  accommodation: AccommodationSchema,
  activities: ActivitiesSchema,
  contact: ContactSchema.optional(),
});
export type Intake = z.infer<typeof IntakeSchema>;

/** The normalized brief that feeds itinerary production (spec §4.1). */
export const TripBriefSchema = z.object({
  id: z.string(),
  createdAt: z.string(),
  when: WhenSchema,
  duration: DurationSchema,
  destinations: DestinationsSchema,
  budget: BudgetSchema,
  pace: PaceEnum,
  accommodation: AccommodationSchema,
  activities: ActivitiesSchema,
  contact: ContactSchema.optional(),
  qualification: QualificationSchema,
});
export type TripBrief = z.infer<typeof TripBriefSchema>;

/** A partial brief accumulated across steps (store shape). */
export type IntakeDraft = Partial<Intake>;
