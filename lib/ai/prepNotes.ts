import { generateObject } from "ai";
import { google } from "@ai-sdk/google";
import { z } from "zod";
import type { TripBrief } from "../schema";
import { getDestination, destinationName } from "../data/destinations";

/**
 * General, hedged trip-prep guidance (visa/health/practical) for the planning
 * checklist. This is NOT personalized legal or medical advice — the traveler's
 * nationality isn't collected, so every note must stay general and point them
 * to an authoritative source to confirm. The UI surfaces this as a disclaimer
 * alongside the notes; do not soften that framing.
 */
export const TripPrepNotesSchema = z.object({
  destinations: z.array(
    z.object({
      name: z.string(),
      visa: z
        .string()
        .describe(
          "One general sentence on visa/entry considerations for this destination. Must not state a definitive requirement for 'the traveler' since nationality is unknown — frame as 'requirements vary by passport' and point to checking the destination's official entry-requirements page.",
        ),
      health: z
        .string()
        .describe(
          "One general sentence on health/vaccine considerations commonly relevant to this destination (e.g. altitude, yellow fever zones, food/water). Frame as commonly recommended, not required, and suggest confirming with a travel clinic or doctor.",
        ),
    }),
  ),
  packingTip: z.string().describe("One practical, trip-wide packing or prep tip."),
  generalNote: z
    .string()
    .describe("One general reminder relevant to any international trip like this one (e.g. passport validity window, travel insurance, reciprocity fees)."),
});
export type TripPrepNotes = z.infer<typeof TripPrepNotesSchema>;

const SYSTEM = `You produce brief, GENERAL trip-prep notes for a travel planning checklist.
You do not know the traveler's nationality, so you must never state a definitive visa
requirement ("you need a visa") — always frame it as varying by passport and direct them
to confirm with the destination's official entry-requirements source. Same caution for
health/vaccine notes: describe what's commonly recommended for the region, not a diagnosis
or a mandate, and suggest confirming with a doctor or travel clinic. Keep every field to
one tight sentence. No fear-mongering, no false certainty.`;

export async function generateTripPrepNotes(brief: TripBrief): Promise<TripPrepNotes | null> {
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    console.log("[ai] GOOGLE_GENERATIVE_AI_API_KEY not set — skipping prep notes");
    return null;
  }
  const modelId = process.env.AI_REVIEW_MODEL || "gemini-3.6-flash";
  const names = brief.destinations.openToSuggestions
    ? ["destination still being decided"]
    : brief.destinations.selected.map((s) => getDestination(s)?.name ?? destinationName(s));

  const prompt = [
    `Destinations: ${names.join(", ")}`,
    `Travel window: ${whenSummary(brief)}`,
    `Trip length: ${brief.duration.nights} nights`,
  ].join("\n");

  try {
    const { object } = await generateObject({
      model: google(modelId),
      schema: TripPrepNotesSchema,
      system: SYSTEM,
      prompt,
    });
    return object;
  } catch (err) {
    console.error("[ai] prep notes generation failed", err);
    return null;
  }
}

function whenSummary(brief: TripBrief): string {
  const w = brief.when;
  if (w.mode === "exact") return `${w.startDate} to ${w.endDate}`;
  if (w.mode === "month") return `months ${w.months?.join(", ")}${w.year ? ` ${w.year}` : ""}`;
  return "flexible dates";
}
