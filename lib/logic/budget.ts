import type { BudgetInput, BudgetTier, Currency } from "../schema";
import { getDestination, destinationName } from "../data/destinations";

/* Static USD conversion — approximate, fine for tiering in v1. */
const USD_PER: Record<Currency, number> = { USD: 1, EUR: 1.08, GBP: 1.27 };
export const CURRENCY_SYMBOL: Record<Currency, string> = {
  USD: "$",
  EUR: "€",
  GBP: "£",
};

export function toUSD(amount: number, currency: Currency): number {
  return amount * USD_PER[currency];
}

/* Rough per-person international airfare by region (USD). */
const REGION_FLIGHT: Record<string, number> = {
  peru: 1100, argentina: 1150, patagonia: 1200, brazil: 1100,
  colombia: 950, ecuador: 1050, chile: 1150, bolivia: 1150,
  portugal: 850, spain: 850, italy: 900, france: 900,
  morocco: 950, "south-africa": 1250, japan: 1300, thailand: 1200,
  indonesia: 1350, iceland: 800,
};

/** Estimated flight per person = the priciest leg among the selection. */
export function estFlightPerPersonUSD(selected: string[]): number {
  if (selected.length === 0) return 1000;
  let max = 0;
  for (const slug of selected) {
    const d = getDestination(slug);
    const est = d ? (REGION_FLIGHT[d.region] ?? 1000) : 1000;
    if (est > max) max = est;
  }
  return max || 1000;
}

/** Budget net of international flights, in USD. */
export function usableBudgetUSD(budget: BudgetInput, selected: string[]): number {
  const perPersonUSD = toUSD(budget.perPerson, budget.currency);
  if (!budget.includesFlights) return perPersonUSD;
  return Math.max(0, perPersonUSD - estFlightPerPersonUSD(selected));
}

/** Derive the tier from ex-flights daily spend (spec §5 step 4). */
export function deriveTier(perPersonExFlightsUSD: number, nights: number): BudgetTier {
  const perDay = perPersonExFlightsUSD / Math.max(1, nights);
  if (perDay < 120) return "lean";
  if (perDay < 280) return "comfort";
  if (perDay < 550) return "elevated";
  return "luxury";
}

export const TIER_META: Record<
  BudgetTier,
  { label: string; phrase: string }
> = {
  lean: {
    label: "Lean",
    phrase: "hostels, guesthouses, and local transit",
  },
  comfort: {
    label: "Comfortable",
    phrase: "comfortable three-star and boutique territory",
  },
  elevated: {
    label: "Elevated",
    phrase: "four-star stays, boutiques, and private guiding",
  },
  luxury: {
    label: "Luxury",
    phrase: "five-star, private villas, and everything handled",
  },
};

/** Blended daily floor (avg across the selection) × nights, in USD. */
function blendedFloorTotalUSD(
  selected: string[],
  nights: number,
  tier: BudgetTier,
): number {
  const slugs = selected.length ? selected : [];
  if (slugs.length === 0) {
    // No selection yet: use a neutral mid-range floor so feedback still works.
    const neutralPerDay = { lean: 80, comfort: 170, elevated: 330, luxury: 660 }[tier];
    return neutralPerDay * nights;
  }
  let sum = 0;
  let count = 0;
  for (const slug of slugs) {
    const d = getDestination(slug);
    if (d) {
      sum += d.dailyCostFloor[tier];
      count++;
    }
  }
  const avgPerDay = count ? sum / count : 80;
  return avgPerDay * nights;
}

export type BudgetFeedback = {
  perDay: number; // in the user's currency
  perDayUSD: number;
  tier: BudgetTier;
  tierLabel: string;
  tierPhrase: string;
  destNames: string[];
  usableUSD: number;
  leanFloorTotalUSD: number;
  belowLeanFloor: boolean;
  headroom: number; // usable / leanFloor  (≥1.4 is a strong lead signal)
  estFlightPerPersonUSD?: number;
  message: string;
};

/** The live sentence under the budget input (spec §5 step 4). */
export function budgetFeedback(
  budget: BudgetInput,
  selected: string[],
  nights: number,
): BudgetFeedback {
  const usableUSD = usableBudgetUSD(budget, selected);
  const tier = deriveTier(usableUSD, nights);
  const perDay = Math.round(
    (budget.includesFlights
      ? Math.max(0, budget.perPerson - estFlightPerPersonUSD(selected) / USD_PER[budget.currency])
      : budget.perPerson) / Math.max(1, nights),
  );
  const leanFloorTotalUSD = blendedFloorTotalUSD(selected, nights, "lean");
  const belowLeanFloor = usableUSD < leanFloorTotalUSD;
  const headroom = leanFloorTotalUSD > 0 ? usableUSD / leanFloorTotalUSD : 0;

  const destNames = selected.map(destinationName);
  const sym = CURRENCY_SYMBOL[budget.currency];
  const acrossPhrase =
    destNames.length === 0
      ? "across your trip"
      : destNames.length <= 2
        ? `across ${destNames.join(" and ")}`
        : `across ${destNames.slice(0, 2).join(", ")} and ${destNames.length - 2} more`;

  const message = `At ${sym}${perDay.toLocaleString()}/day ${acrossPhrase} you'll be in ${TIER_META[tier].phrase}.`;

  return {
    perDay,
    perDayUSD: usableUSD / Math.max(1, nights),
    tier,
    tierLabel: TIER_META[tier].label,
    tierPhrase: TIER_META[tier].phrase,
    destNames,
    usableUSD,
    leanFloorTotalUSD,
    belowLeanFloor,
    headroom,
    estFlightPerPersonUSD: budget.includesFlights
      ? estFlightPerPersonUSD(selected)
      : undefined,
    message,
  };
}
