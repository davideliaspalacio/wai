import type { TripBrief } from "../schema";
import type { BudgetTier } from "../schema";
import { getDestination } from "../data/destinations";
import { estFlightPerPersonUSD } from "../logic/budget";
import type { BudgetBreakdown } from "./types";

const NEUTRAL_DAILY: Record<BudgetTier, number> = {
  lean: 80,
  comfort: 170,
  elevated: 330,
  luxury: 660,
};

/** Average per-day cost floor across the selection at the brief's tier. */
function avgDailyFloor(brief: TripBrief): number {
  const tier = brief.budget.tier;
  const slugs = brief.destinations.selected;
  if (slugs.length === 0) return NEUTRAL_DAILY[tier];
  let sum = 0;
  let n = 0;
  for (const slug of slugs) {
    const d = getDestination(slug);
    if (d) {
      sum += d.dailyCostFloor[tier];
      n++;
    }
  }
  return n ? sum / n : NEUTRAL_DAILY[tier];
}

/**
 * A baseline budget estimate from the catalog's tier floors + a regional
 * flight estimate. A lower-bound planning figure — swap for live quotes once
 * a pricing API (Amadeus) is wired.
 */
export function estimateBudget(brief: TripBrief): BudgetBreakdown {
  const nights = brief.duration.nights;
  const travelers = brief.budget.travelers;
  const dailyTotal = avgDailyFloor(brief) * nights;

  const lodging = Math.round(dailyTotal * 0.55);
  const ground = Math.round(dailyTotal * 0.2);
  const activities = Math.round(dailyTotal * 0.25);
  const flights = Math.round(estFlightPerPersonUSD(brief.destinations.selected));

  const perPerson = flights + lodging + ground + activities;

  return {
    currency: "USD",
    travelers,
    nights,
    flightsPerPerson: flights,
    lodgingPerPerson: lodging,
    groundPerPerson: ground,
    activitiesPerPerson: activities,
    perPerson,
    tripTotal: perPerson * travelers,
    note: `Baseline estimate from ${brief.budget.tier}-tier daily floors + a regional flight estimate. Replace with live quotes when a pricing API is connected.`,
  };
}
