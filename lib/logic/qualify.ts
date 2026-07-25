import type { TripBrief, Qualification, Month } from "../schema";
import { usableBudgetUSD } from "./budget";
import { getDestination } from "../data/destinations";

/** Blended lean floor (USD) for the selection × nights — mirrors budget.ts. */
function leanFloorTotalUSD(selected: string[], nights: number): number {
  if (selected.length === 0) return 80 * nights; // neutral floor when open to suggestions
  let sum = 0;
  let count = 0;
  for (const slug of selected) {
    const d = getDestination(slug);
    if (d) {
      sum += d.dailyCostFloor.lean;
      count++;
    }
  }
  const avg = count ? sum / count : 80;
  return avg * nights;
}

/** Approximate whole/fractional months from `now` to a future date. */
function monthsUntil(now: Date, future: Date): number {
  return (future.getTime() - now.getTime()) / (1000 * 60 * 60 * 24 * 30.44);
}

/** Earliest plausible travel date implied by the "when" answer. */
function earliestDate(brief: TripBrief, now: Date): Date | null {
  const w = brief.when;
  if (w.mode === "exact" && w.startDate) return new Date(w.startDate + "T00:00:00");
  if (w.mode === "month" && w.months?.length) {
    const minMonth = Math.min(...(w.months as Month[]));
    const year = w.year ?? guessYear(now, minMonth);
    return new Date(year, minMonth - 1, 1);
  }
  return null;
}

function guessYear(now: Date, month: number): number {
  // If the month has passed this year, assume next year.
  return month - 1 >= now.getMonth() ? now.getFullYear() : now.getFullYear() + 1;
}

/**
 * Score the lead (spec §6). Scores, never gates — the flow always completes.
 * `now` is injectable for deterministic tests.
 */
export function qualify(brief: TripBrief, now: Date = new Date()): Qualification {
  const reasons: string[] = [];
  let score = 0;

  const selected = brief.destinations.selected;
  const nights = brief.duration.nights;
  const usable = usableBudgetUSD(brief.budget, selected);
  const leanFloor = leanFloorTotalUSD(selected, nights);

  // + Budget ≥ 1.4× the lean floor for the selection → +30
  if (leanFloor > 0 && usable >= 1.4 * leanFloor) {
    score += 30;
    reasons.push("Budget comfortably above the minimum for the selection (+30)");
  }

  // + Dates within 9 months and mode is exact or month → +20
  if (brief.when.mode === "exact" || brief.when.mode === "month") {
    const when = earliestDate(brief, now);
    if (when && monthsUntil(now, when) <= 9 && when.getTime() >= now.getTime() - 1000 * 60 * 60 * 24) {
      score += 20;
      reasons.push("Traveling within nine months with dates in mind (+20)");
    }
  }

  // + 2 or more travelers → +10
  if (brief.budget.travelers >= 2) {
    score += 10;
    reasons.push("Two or more travelers (+10)");
  }

  // + Any mustDo text entered → +15
  if (brief.activities.mustDo.length >= 1) {
    score += 15;
    reasons.push("Named something they must do (+15)");
  }

  // − Budget below lean floor → −40
  if (leanFloor > 0 && usable < leanFloor) {
    score -= 40;
    reasons.push("Budget below the minimum for the selection (−40)");
  }

  // − Duration under 4 nights → −20
  if (nights < 4) {
    score -= 20;
    reasons.push("Very short trip, under four nights (−20)");
  }

  // − Dates flexible with no year set → −15
  if (brief.when.mode === "flexible" && !brief.when.year) {
    score -= 15;
    reasons.push("Dates fully open, no year set (−15)");
  }

  return { qualified: score >= 40, reasons, score };
}
