import { generateObject } from "ai";
import { google } from "@ai-sdk/google";
import { z } from "zod";
import type { TripBrief } from "../schema";
import { destinationName } from "../data/destinations";
import { TIER_META } from "../logic/budget";

/**
 * An internal, planner-facing read on the traveler — generated from the brief
 * by the AI Gateway. It enriches (does not replace) the deterministic
 * qualification score. Runs on submit; stored with the lead for the admin.
 */
export const TravelerReviewSchema = z.object({
  headline: z.string().describe("A vivid one-line characterization of this traveler"),
  profile: z
    .string()
    .describe("2–3 sentences on who they are and their travel style, inferred from the brief"),
  fit: z
    .enum(["strong", "promising", "exploratory"])
    .describe("How well this trip fits how we plan — a qualitative read, not the score"),
  loves: z
    .array(z.string())
    .describe("2–4 concrete things this traveler would love on this trip"),
  watchouts: z
    .array(z.string())
    .describe("1–3 planning tensions or risks to handle (feasibility, budget, pace)"),
  pitchAngle: z
    .string()
    .describe("One sentence on how a planner should open the conversation"),
});
export type TravelerReview = z.infer<typeof TravelerReviewSchema>;

const SYSTEM = `You are a senior travel-planning strategist writing a short internal brief for your sales and planning team about an incoming lead.
Base everything strictly on the intake provided. Be specific and honest — if the trip is thin, ambitious, or over-scoped, say so plainly in watchouts.
Never address the traveler; this is internal. Keep every field tight and concrete. No marketing fluff.`;

/** PII-free summary of the brief for the model prompt. */
function briefToPrompt(brief: TripBrief): string {
  const dests = brief.destinations.openToSuggestions
    ? "Open to suggestions (no destinations chosen)"
    : brief.destinations.selected.map(destinationName).join(", ");
  const when =
    brief.when.mode === "exact"
      ? `Exact dates ${brief.when.startDate} to ${brief.when.endDate}`
      : brief.when.mode === "month"
        ? `Target month(s) ${brief.when.months?.join(", ")}${brief.when.year ? ` in ${brief.when.year}` : ""}`
        : `Flexible${brief.when.year ? ` within ${brief.when.year}` : ", no year set"}`;

  return [
    `Timing: ${when}`,
    `Length: ${brief.duration.nights} nights (flexibility: ${brief.duration.flexibility})`,
    `Destinations: ${dests}`,
    `Budget: ${brief.budget.currency} ${brief.budget.perPerson.toLocaleString()} per person for ${brief.budget.travelers} traveler(s), international flights ${brief.budget.includesFlights ? "included" : "excluded"} — derived tier: ${brief.budget.tier} (${TIER_META[brief.budget.tier].phrase})`,
    `Pace: ${brief.pace}`,
    `Accommodation: prefers ${brief.accommodation.types.join(", ")}; top priority is ${brief.accommodation.priority}`,
    `Activity interests: ${brief.activities.categories.join(", ") || "none specified"}`,
    `Must do: ${brief.activities.mustDo.join("; ") || "—"}`,
    `Wants to avoid: ${brief.activities.avoid.join("; ") || "—"}`,
    `Automated qualification: ${brief.qualification.qualified ? "QUALIFIED" : "not qualified"} (score ${brief.qualification.score}). Signals: ${brief.qualification.reasons.join("; ") || "none"}`,
  ].join("\n");
}

export async function reviewTraveler(brief: TripBrief): Promise<TravelerReview | null> {
  // Google Gemini via @ai-sdk/google (reads GOOGLE_GENERATIVE_AI_API_KEY).
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    console.log("[ai] GOOGLE_GENERATIVE_AI_API_KEY not set — skipping traveler review");
    return null;
  }
  const modelId = process.env.AI_REVIEW_MODEL || "gemini-3.6-flash";
  try {
    const { object } = await generateObject({
      model: google(modelId),
      schema: TravelerReviewSchema,
      system: SYSTEM,
      prompt: briefToPrompt(brief),
    });
    return object;
  } catch (err) {
    console.error("[ai] traveler review failed", err);
    return null;
  }
}
