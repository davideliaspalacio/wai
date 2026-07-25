import type { When, Duration } from "../schema";
import { DESTINATIONS, type Destination } from "../data/destinations";
import { monthsFromWhen, bestSeason, seasonHint } from "./seasonality";

export type Band = "best" | "also" | "later";

export type RankedDestination = Destination & {
  seasonNumeric: number;
  band: Band;
  regionDensity: number;
  reason: string; // why it's in its band (season hint)
};

/** Map a numeric season score to a display band. */
function bandFor(numeric: number): Band {
  if (numeric >= 3) return "best"; // ideal months available
  if (numeric >= 1) return "also"; // good or shoulder
  return "later"; // avoid in every candidate month
}

/**
 * Rank the catalog for the given dates + duration (spec §5 step 3).
 *   1. score seasonality for the candidate months
 *   2. drop destinations whose minNights exceeds the trip length
 *   3. sort by season, then by regional density (better multi-stop trips)
 *   4. group into best / also / later bands
 */
export function rankDestinations(
  when: When,
  duration: Duration,
): RankedDestination[] {
  const months = monthsFromWhen(when);
  // Flexible durations tolerate longer-minimum destinations.
  const slack =
    duration.flexibility === "open" ? 7 : duration.flexibility === "plus_minus_3" ? 3 : 0;
  const effectiveNights = duration.nights + slack;

  const kept = DESTINATIONS.filter((d) => d.minNights <= effectiveNights).map(
    (d) => {
      const { numeric } = bestSeason(d, months);
      const band = bandFor(numeric);
      return { ...d, seasonNumeric: numeric, band, regionDensity: 0, reason: seasonHint(d) };
    },
  );

  // Regional density = how many *viable* (non-later) picks share the region.
  const densityByRegion = new Map<string, number>();
  for (const d of kept) {
    if (d.band !== "later") {
      densityByRegion.set(d.region, (densityByRegion.get(d.region) ?? 0) + 1);
    }
  }
  for (const d of kept) d.regionDensity = densityByRegion.get(d.region) ?? 0;

  kept.sort((a, b) => {
    if (b.seasonNumeric !== a.seasonNumeric) return b.seasonNumeric - a.seasonNumeric;
    if (b.regionDensity !== a.regionDensity) return b.regionDensity - a.regionDensity;
    if (a.region !== b.region) return a.region.localeCompare(b.region);
    return a.name.localeCompare(b.name);
  });

  return kept;
}

export function groupByBand(ranked: RankedDestination[]): {
  best: RankedDestination[];
  also: RankedDestination[];
  later: RankedDestination[];
} {
  return {
    best: ranked.filter((d) => d.band === "best"),
    also: ranked.filter((d) => d.band === "also"),
    later: ranked.filter((d) => d.band === "later"),
  };
}
