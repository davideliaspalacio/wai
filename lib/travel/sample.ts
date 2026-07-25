import type { TripBrief, BudgetTier } from "../schema";
import { getDestination, destinationName } from "../data/destinations";
import { estFlightPerPersonUSD } from "../logic/budget";
import { estimateBudget } from "./budget";
import { tripDates, cleanCity, bookingHotelUrl, hotellookUrl, googleFlightsUrl, carUrl } from "./links";
import type { FlightOption, HotelOption, CarOption } from "./types";

/* Deterministic per-lead output (stable across refreshes) — seeded RNG. */
function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CARRIERS = ["LATAM", "Avianca", "TAP Air Portugal", "Iberia", "Delta", "United", "Air Europa", "Copa Airlines"];
const HOTEL_PREFIX = ["Casa", "The", "Hotel", "Palacio", "Villa"];
const HOTEL_SUFFIX = ["Boutique", "Suites", "House", "Grand", "Retreat"];
const CAR_VENDORS = ["Hertz", "Avis", "Europcar", "Sixt", "Localiza"];

const STARS: Record<BudgetTier, number> = { lean: 3, comfort: 3, elevated: 4, luxury: 5 };
const CAR_CATEGORY: Record<BudgetTier, string> = {
  lean: "Economy",
  comfort: "Compact",
  elevated: "Intermediate SUV",
  luxury: "Premium SUV",
};

/** Sample flights, hotels, cars — placeholder cards with real booking links. */
export function sampleOptions(brief: TripBrief): {
  flights: FlightOption[];
  hotels: HotelOption[];
  cars: CarOption[];
} {
  const rng = mulberry32(hashStr(brief.id || brief.contact?.email || "seed"));
  const dates = tripDates(brief);
  const adults = Math.max(1, brief.budget.travelers);
  const nights = brief.duration.nights;
  const tier = brief.budget.tier;
  const budget = estimateBudget(brief);
  const nightlyBase = Math.max(40, Math.round(budget.lodgingPerPerson / Math.max(1, nights)));

  const cities = brief.destinations.selected.slice(0, 3).map((slug) => ({
    slug,
    city: cleanCity(getDestination(slug)?.name ?? destinationName(slug)),
  }));

  const pick = <T,>(arr: T[]) => arr[Math.floor(rng() * arr.length)];
  const vary = (base: number, spread: number) => Math.round(base * (1 - spread + rng() * spread * 2));

  // Flights to the gateway (first) city — international legs usually land there.
  const flights: FlightOption[] = [];
  const flightBase = estFlightPerPersonUSD(brief.destinations.selected);
  if (cities.length) {
    const gateway = cities[0].city;
    flights.push(
      {
        id: "f1",
        carrier: pick(CARRIERS),
        toCity: gateway,
        stops: 0,
        durationHours: Math.round(9 + rng() * 6),
        priceUSD: vary(flightBase * 1.15, 0.1),
        bookingUrl: googleFlightsUrl(gateway),
        sample: true,
      },
      {
        id: "f2",
        carrier: pick(CARRIERS),
        toCity: gateway,
        stops: 1,
        durationHours: Math.round(13 + rng() * 8),
        priceUSD: vary(flightBase * 0.85, 0.1),
        bookingUrl: googleFlightsUrl(gateway),
        sample: true,
      },
    );
  }

  // Two stays per city, around the tier's nightly baseline.
  const hotels: HotelOption[] = [];
  for (const { city } of cities) {
    for (let i = 0; i < 2; i++) {
      const nightly = vary(nightlyBase * (i === 0 ? 1 : 1.35), 0.15);
      const stars = Math.min(5, STARS[tier] + (i === 1 && tier !== "luxury" ? 1 : 0));
      const name =
        i === 0 ? `${pick(HOTEL_PREFIX)} ${city}` : `${city} ${pick(HOTEL_SUFFIX)}`;
      hotels.push({
        id: `h-${city}-${i}`,
        name,
        city,
        stars,
        rating: Math.round((78 + rng() * 20)) / 10,
        nightlyUSD: nightly,
        nights,
        totalUSD: nightly * nights,
        bookingUrl: process.env.TRAVELPAYOUTS_TOKEN
          ? hotellookUrl(city, adults, dates)
          : bookingHotelUrl(city, adults, dates),
        sample: true,
      });
    }
  }

  // One car per city.
  const cars: CarOption[] = cities.map(({ city }) => {
    const perDay = vary({ lean: 35, comfort: 55, elevated: 85, luxury: 130 }[tier], 0.15);
    return {
      id: `c-${city}`,
      vendor: pick(CAR_VENDORS),
      category: CAR_CATEGORY[tier],
      city,
      perDayUSD: perDay,
      days: Math.max(1, Math.round(nights / Math.max(1, cities.length))),
      totalUSD: perDay * Math.max(1, Math.round(nights / Math.max(1, cities.length))),
      bookingUrl: carUrl(city),
      sample: true,
    };
  });

  return { flights, hotels, cars };
}
