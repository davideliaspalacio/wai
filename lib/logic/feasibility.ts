import { getDestination, type Destination } from "../data/destinations";

const USABLE_HOURS_PER_DAY = 12; // waking hours the transfer share is measured against
const LEG_OVERHEAD_HOURS = 3; // airport/check-in/ground friction beyond the ride itself
const TRANSFER_WARN_SHARE = 0.15; // spec §5 step 3: warn above 15% of the trip

/** Great-circle distance in km. */
function haversineKm(a: [number, number], b: [number, number]): number {
  const R = 6371;
  const dLat = ((b[0] - a[0]) * Math.PI) / 180;
  const dLng = ((b[1] - a[1]) * Math.PI) / 180;
  const lat1 = (a[0] * Math.PI) / 180;
  const lat2 = (b[0] * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Estimate a transfer when the catalog has no explicit connection. */
function estimateHours(a: Destination, b: Destination): { hours: number; mode: "air" | "road" } {
  const km = haversineKm(a.coords, b.coords);
  if (km < 250) return { hours: Math.max(1, km / 70), mode: "road" };
  // rough short/medium/long-haul flight time + fixed buffer
  return { hours: Math.max(1.5, km / 750 + 1.5), mode: "air" };
}

export type Leg = { from: string; to: string; hours: number; mode: "air" | "rail" | "road" };

/** Door-to-door transfer between two destinations (connections are bidirectional). */
export function transferBetween(fromSlug: string, toSlug: string): Leg {
  if (fromSlug === toSlug) return { from: fromSlug, to: toSlug, hours: 0, mode: "road" };
  const a = getDestination(fromSlug);
  const b = getDestination(toSlug);
  if (!a || !b) return { from: fromSlug, to: toSlug, hours: 6, mode: "air" };

  const direct =
    a.connections.find((c) => c.to === toSlug) ??
    b.connections.find((c) => c.to === fromSlug);
  if (direct) return { from: fromSlug, to: toSlug, hours: direct.hours, mode: direct.mode };

  const est = estimateHours(a, b);
  return { from: fromSlug, to: toSlug, hours: est.hours, mode: est.mode };
}

/** Cap on how many stops fit (spec §5 step 3): floor(nights / 3), min 1. */
export function maxStops(nights: number): number {
  return Math.max(1, Math.floor(nights / 3));
}

export type Feasibility = {
  stops: number;
  maxStops: number;
  overStops: boolean;
  legs: Leg[];
  totalTransferHours: number; // ride time only
  effectiveTransferHours: number; // ride time + per-leg overhead
  transferShare: number; // effective transfer / usable trip hours
  transferWarn: boolean;
};

/**
 * Feasibility of a selection at a given trip length. Selection order is the
 * intended route (spec: destinations.selected is ordered). Never blocks —
 * the caller surfaces warnings and lets the user decide.
 */
export function checkFeasibility(
  selected: string[],
  nights: number,
): Feasibility {
  const legs: Leg[] = [];
  for (let i = 1; i < selected.length; i++) {
    legs.push(transferBetween(selected[i - 1], selected[i]));
  }
  const totalTransferHours = legs.reduce((sum, l) => sum + l.hours, 0);
  const effectiveTransferHours =
    totalTransferHours + legs.length * LEG_OVERHEAD_HOURS;
  const usable = Math.max(1, nights * USABLE_HOURS_PER_DAY);
  const transferShare = effectiveTransferHours / usable;

  return {
    stops: selected.length,
    maxStops: maxStops(nights),
    overStops: selected.length > maxStops(nights),
    legs,
    totalTransferHours,
    effectiveTransferHours,
    transferShare,
    transferWarn: transferShare > TRANSFER_WARN_SHARE,
  };
}

export type PairAffordance = {
  pairs: boolean;
  nearestSlug?: string;
  hours?: number;
  mode?: "air" | "rail" | "road";
  sameRegion?: boolean;
};

/**
 * Does a candidate pair well with what's already picked? Used to re-rank
 * remaining options by proximity after each selection (spec §5 step 3).
 */
export function pairsWellWith(
  selected: string[],
  candidateSlug: string,
): PairAffordance {
  if (selected.length === 0) return { pairs: false };
  const candidate = getDestination(candidateSlug);
  if (!candidate) return { pairs: false };

  let best: PairAffordance = { pairs: false, hours: Infinity };
  for (const s of selected) {
    const other = getDestination(s);
    if (!other) continue;
    const leg = transferBetween(s, candidateSlug);
    const sameRegion = other.region === candidate.region;
    const closeEnough = sameRegion || leg.hours <= 3.5;
    if (closeEnough && leg.hours < (best.hours ?? Infinity)) {
      best = {
        pairs: true,
        nearestSlug: s,
        hours: leg.hours,
        mode: leg.mode,
        sameRegion,
      };
    }
  }
  return best.pairs ? best : { pairs: false };
}

/** Sort key: proximity to the current selection (lower = pairs better). */
export function proximityScore(selected: string[], candidateSlug: string): number {
  if (selected.length === 0) return 0;
  let min = Infinity;
  for (const s of selected) {
    const leg = transferBetween(s, candidateSlug);
    const other = getDestination(s);
    const cand = getDestination(candidateSlug);
    const regionBonus = other && cand && other.region === cand.region ? -2 : 0;
    min = Math.min(min, leg.hours + regionBonus);
  }
  return min;
}
