import { MONTHS, type Month, type SeasonScore, type When } from "../schema";
import type { Destination } from "../data/destinations";

export const SEASON_NUMERIC: Record<SeasonScore, number> = {
  ideal: 3,
  good: 2,
  shoulder: 1,
  avoid: 0,
};

const NUMERIC_TO_BAND: Record<number, SeasonScore> = {
  3: "ideal",
  2: "good",
  1: "shoulder",
  0: "avoid",
};

const MONTH_ABBR = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

/** Which candidate months does the "when" answer imply? (spec §5 step 1) */
export function monthsFromWhen(when: When): Month[] {
  if (when.mode === "month") {
    const ms = (when.months ?? []).filter((m) => m >= 1 && m <= 12) as Month[];
    return ms.length ? ms : [...MONTHS];
  }
  if (when.mode === "exact" && when.startDate && when.endDate) {
    const start = new Date(when.startDate + "T00:00:00");
    const end = new Date(when.endDate + "T00:00:00");
    if (isNaN(start.getTime()) || isNaN(end.getTime())) return [...MONTHS];
    const out = new Set<Month>();
    // Walk month-by-month from start to end (cap at 12 distinct months).
    const cursor = new Date(start.getFullYear(), start.getMonth(), 1);
    let guard = 0;
    while (cursor <= end && guard < 24) {
      out.add((cursor.getMonth() + 1) as Month);
      cursor.setMonth(cursor.getMonth() + 1);
      guard++;
    }
    return out.size ? [...out] : [...MONTHS];
  }
  // flexible → every month is fair game, which keeps more places viable.
  return [...MONTHS];
}

/** Best achievable season score for a destination across candidate months. */
export function bestSeason(
  dest: Destination,
  months: Month[],
): { numeric: number; band: SeasonScore } {
  let best = 0;
  for (const m of months) {
    const n = SEASON_NUMERIC[dest.seasonality[m]];
    if (n > best) best = n;
  }
  return { numeric: best, band: NUMERIC_TO_BAND[best] };
}

/** Contiguous month ranges (wrapping Dec→Jan) that hit at least `min` score. */
function bandRanges(dest: Destination, min: number): string {
  const good = MONTHS.filter((m) => SEASON_NUMERIC[dest.seasonality[m]] >= min);
  if (good.length === 0) return "";
  if (good.length === 12) return "year-round";

  // Order months so a Dec→Jan wrap reads as one range.
  const set = new Set(good);
  const ranges: [number, number][] = [];
  let start: number | null = null;
  const seq = [...MONTHS, ...MONTHS]; // allow wrap
  let used = 0;
  // Find a month whose predecessor is NOT in the set to start cleanly.
  const prevMonth = (m: Month): Month => (((m + 10) % 12) + 1) as Month;
  const anchor =
    MONTHS.find((m) => set.has(m) && !set.has(prevMonth(m))) ?? good[0];
  const anchorIdx = MONTHS.indexOf(anchor);
  for (let i = anchorIdx; i < anchorIdx + 12; i++) {
    const m = seq[i];
    if (set.has(m)) {
      if (start === null) start = m;
      used++;
    } else if (start !== null) {
      ranges.push([start, seq[i - 1]]);
      start = null;
    }
  }
  if (start !== null) ranges.push([start, seq[anchorIdx + 11]]);
  if (used === 0) return "";

  return ranges
    .map(([a, b]) =>
      a === b ? MONTH_ABBR[a - 1] : `${MONTH_ABBR[a - 1]}–${MONTH_ABBR[b - 1]}`,
    )
    .join(", ");
}

/** Short human hint like "Best Apr–Jun, Sep–Oct". */
export function seasonHint(dest: Destination): string {
  const ideal = bandRanges(dest, 3);
  if (ideal) return `Best ${ideal}`;
  const good = bandRanges(dest, 2);
  if (good) return `Good ${good}`;
  return "Shoulder most of the year";
}
