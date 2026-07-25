import type { TripBrief } from "../schema";
import { getDestination, destinationName } from "../data/destinations";
import { buildLinks, cleanCity } from "./links";
import { estimateBudget } from "./budget";
import { sampleOptions } from "./sample";
import { hasTravelpayouts, tpFlights } from "./travelpayouts";
import type { TravelResearch } from "./types";

export * from "./types";

/**
 * Assemble travel research for a lead. Booking links and the budget estimate
 * are always real. Flights come live from Travelpayouts when TRAVELPAYOUTS_TOKEN
 * is set (falling back to sample on error/empty). Stays and cars stay sample
 * until the Hotellook/cars programs are activated on the Travelpayouts account.
 */
export async function researchTravel(brief: TripBrief): Promise<TravelResearch> {
  const { flights: sampleFlights, hotels, cars } = sampleOptions(brief);

  let flights = sampleFlights;
  let provider: TravelResearch["provider"] = "sample";

  if (hasTravelpayouts()) {
    const live = await tpFlights(brief).catch(() => []);
    if (live.length > 0) {
      flights = live;
      provider = "travelpayouts";
    }
  }

  return {
    provider,
    generatedAt: new Date().toISOString(),
    cities: brief.destinations.selected.map((s) =>
      cleanCity(getDestination(s)?.name ?? destinationName(s)),
    ),
    links: buildLinks(brief),
    flights,
    hotels,
    cars,
    budget: estimateBudget(brief),
  };
}
