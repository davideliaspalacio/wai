import {
  MONTHS,
  type Month,
  type SeasonScore,
  type BudgetTier,
  type ActivityCategory,
  type AccommodationType,
} from "../schema";

export type Connection = {
  to: string; // destination slug
  hours: number; // typical door-to-door transfer time
  mode: "air" | "rail" | "road";
};

export type Destination = {
  slug: string;
  name: string;
  country: string;
  region: string; // clustering key for nearby picks
  coords: [number, number]; // [lat, lng]
  seasonality: Record<Month, SeasonScore>;
  minNights: number; // below this the transfer isn't worth it
  idealNights: [number, number];
  dailyCostFloor: Record<BudgetTier, number>; // per person, per day (USD)
  connections: Connection[];
  tags: ActivityCategory[];
  accommodationAvailable: AccommodationType[];
};

/* -------------------------- authoring helpers -------------------------- */

// Fill a 12-month season record from a compact band spec. Unlisted months
// take `base`. Bands must not overlap.
function seasons(
  spec: Partial<Record<SeasonScore, Month[]>>,
  base: SeasonScore = "shoulder",
): Record<Month, SeasonScore> {
  const out = {} as Record<Month, SeasonScore>;
  for (const m of MONTHS) out[m] = base;
  (Object.entries(spec) as [SeasonScore, Month[]][]).forEach(([score, months]) =>
    months.forEach((m) => (out[m] = score)),
  );
  return out;
}

function costs(
  lean: number,
  comfort: number,
  elevated: number,
  luxury: number,
): Record<BudgetTier, number> {
  return { lean, comfort, elevated, luxury };
}

// Placeholder cost templates (USD / person / day). Replace with real
// floors from past trips — see spec §10 open question 2.
const CHEAP = () => costs(45, 110, 240, 480);
const VALUE = () => costs(65, 140, 290, 580);
const MID = () => costs(85, 170, 330, 660);
const HIGH = () => costs(120, 230, 430, 860);
const PREMIUM = () => costs(165, 300, 560, 1120);

/* ----------------------------- the catalog ----------------------------- *
 * 30 seeded destinations, South America–weighted with global options.
 * Seasonality + cost floors are plausible placeholders your team owns.
 * ---------------------------------------------------------------------- */

export const DESTINATIONS: Destination[] = [
  // ---- Peru ----
  {
    slug: "lima",
    name: "Lima",
    country: "Peru",
    region: "peru",
    coords: [-12.05, -77.04],
    seasonality: seasons({ ideal: [12, 1, 2, 3, 4], good: [5, 11] }),
    minNights: 2,
    idealNights: [2, 3],
    dailyCostFloor: VALUE(),
    connections: [
      { to: "cusco", hours: 1.5, mode: "air" },
      { to: "arequipa", hours: 1.5, mode: "air" },
    ],
    tags: ["food_wine", "culture", "history", "art"],
    accommodationAvailable: ["hostel", "guesthouse", "apartment", "hotel", "boutique"],
  },
  {
    slug: "cusco",
    name: "Cusco & Machu Picchu",
    country: "Peru",
    region: "peru",
    coords: [-13.53, -71.97],
    seasonality: seasons({ ideal: [5, 6, 7, 8, 9], good: [4, 10], avoid: [1, 2] }),
    minNights: 3,
    idealNights: [3, 5],
    dailyCostFloor: VALUE(),
    connections: [
      { to: "lima", hours: 1.5, mode: "air" },
      { to: "arequipa", hours: 1, mode: "air" },
    ],
    tags: ["history", "adventure", "culture", "scenic"],
    accommodationAvailable: ["hostel", "guesthouse", "hotel", "boutique", "lodge"],
  },
  {
    slug: "arequipa",
    name: "Arequipa & Colca",
    country: "Peru",
    region: "peru",
    coords: [-16.41, -71.54],
    seasonality: seasons({ ideal: [4, 5, 6, 7, 8, 9, 10, 11], avoid: [2] }),
    minNights: 2,
    idealNights: [2, 4],
    dailyCostFloor: VALUE(),
    connections: [
      { to: "lima", hours: 1.5, mode: "air" },
      { to: "cusco", hours: 1, mode: "air" },
    ],
    tags: ["history", "culture", "adventure", "scenic"],
    accommodationAvailable: ["guesthouse", "hotel", "boutique"],
  },
  // ---- Argentina ----
  {
    slug: "buenos_aires",
    name: "Buenos Aires",
    country: "Argentina",
    region: "argentina",
    coords: [-34.6, -58.38],
    seasonality: seasons({ ideal: [3, 4, 5, 9, 10, 11], good: [12, 1, 2] }),
    minNights: 3,
    idealNights: [3, 5],
    dailyCostFloor: VALUE(),
    connections: [
      { to: "mendoza", hours: 1.7, mode: "air" },
      { to: "iguazu", hours: 1.8, mode: "air" },
      { to: "el_calafate", hours: 3.3, mode: "air" },
      { to: "bariloche", hours: 2.3, mode: "air" },
      { to: "santiago", hours: 2, mode: "air" },
      { to: "rio_de_janeiro", hours: 3, mode: "air" },
    ],
    tags: ["culture", "food_wine", "nightlife", "art"],
    accommodationAvailable: ["hostel", "guesthouse", "apartment", "hotel", "boutique"],
  },
  {
    slug: "mendoza",
    name: "Mendoza",
    country: "Argentina",
    region: "argentina",
    coords: [-32.89, -68.84],
    seasonality: seasons({ ideal: [3, 4, 10, 11], good: [12, 1, 2] }),
    minNights: 2,
    idealNights: [2, 4],
    dailyCostFloor: VALUE(),
    connections: [
      { to: "buenos_aires", hours: 1.7, mode: "air" },
      { to: "santiago", hours: 1, mode: "air" },
    ],
    tags: ["food_wine", "nature", "scenic", "adventure"],
    accommodationAvailable: ["guesthouse", "apartment", "hotel", "boutique", "lodge"],
  },
  {
    slug: "el_calafate",
    name: "El Calafate & Glaciers",
    country: "Argentina",
    region: "patagonia",
    coords: [-50.34, -72.27],
    seasonality: seasons({ ideal: [12, 1, 2], good: [11, 3], avoid: [6, 7, 8] }),
    minNights: 3,
    idealNights: [3, 4],
    dailyCostFloor: HIGH(),
    connections: [
      { to: "buenos_aires", hours: 3.3, mode: "air" },
      { to: "bariloche", hours: 1.8, mode: "air" },
    ],
    tags: ["nature", "scenic", "adventure", "wildlife"],
    accommodationAvailable: ["guesthouse", "hotel", "boutique", "lodge"],
  },
  {
    slug: "bariloche",
    name: "Bariloche & Lakes",
    country: "Argentina",
    region: "patagonia",
    coords: [-41.13, -71.31],
    seasonality: seasons({ ideal: [12, 1, 2], good: [3, 11, 7, 8] }),
    minNights: 3,
    idealNights: [3, 5],
    dailyCostFloor: MID(),
    connections: [
      { to: "buenos_aires", hours: 2.3, mode: "air" },
      { to: "el_calafate", hours: 1.8, mode: "air" },
      { to: "mendoza", hours: 2, mode: "air" },
    ],
    tags: ["nature", "adventure", "scenic", "food_wine"],
    accommodationAvailable: ["guesthouse", "apartment", "hotel", "boutique", "lodge"],
  },
  // ---- Brazil ----
  {
    slug: "rio_de_janeiro",
    name: "Rio de Janeiro",
    country: "Brazil",
    region: "brazil",
    coords: [-22.91, -43.17],
    seasonality: seasons({ ideal: [12, 1, 2, 3], good: [4, 10, 11] }),
    minNights: 3,
    idealNights: [3, 5],
    dailyCostFloor: MID(),
    connections: [
      { to: "iguazu", hours: 2, mode: "air" },
      { to: "buenos_aires", hours: 3, mode: "air" },
    ],
    tags: ["beach", "culture", "nature", "nightlife", "scenic"],
    accommodationAvailable: ["hostel", "guesthouse", "apartment", "hotel", "boutique", "resort"],
  },
  {
    slug: "iguazu",
    name: "Iguazú Falls",
    country: "Argentina / Brazil",
    region: "brazil",
    coords: [-25.69, -54.44],
    seasonality: seasons({ ideal: [3, 4, 5, 8, 9, 10], good: [1, 2, 6, 7, 11, 12] }),
    minNights: 1,
    idealNights: [1, 2],
    dailyCostFloor: VALUE(),
    connections: [
      { to: "rio_de_janeiro", hours: 2, mode: "air" },
      { to: "buenos_aires", hours: 1.8, mode: "air" },
    ],
    tags: ["nature", "scenic", "wildlife", "adventure"],
    accommodationAvailable: ["guesthouse", "hotel", "boutique", "lodge", "resort"],
  },
  // ---- Colombia ----
  {
    slug: "cartagena",
    name: "Cartagena",
    country: "Colombia",
    region: "colombia",
    coords: [10.39, -75.51],
    seasonality: seasons({ ideal: [12, 1, 2, 3, 4], good: [7, 8] }),
    minNights: 2,
    idealNights: [2, 4],
    dailyCostFloor: VALUE(),
    connections: [{ to: "bogota", hours: 1.5, mode: "air" }],
    tags: ["beach", "culture", "history", "food_wine", "nightlife"],
    accommodationAvailable: ["hostel", "guesthouse", "apartment", "hotel", "boutique"],
  },
  {
    slug: "bogota",
    name: "Bogotá",
    country: "Colombia",
    region: "colombia",
    coords: [4.71, -74.07],
    seasonality: seasons({ ideal: [12, 1, 2, 3, 7, 8], good: [4, 9] }),
    minNights: 2,
    idealNights: [2, 3],
    dailyCostFloor: VALUE(),
    connections: [
      { to: "cartagena", hours: 1.5, mode: "air" },
      { to: "quito", hours: 1.5, mode: "air" },
    ],
    tags: ["culture", "art", "food_wine", "history"],
    accommodationAvailable: ["hostel", "guesthouse", "apartment", "hotel", "boutique"],
  },
  // ---- Ecuador ----
  {
    slug: "quito",
    name: "Quito",
    country: "Ecuador",
    region: "ecuador",
    coords: [-0.18, -78.47],
    seasonality: seasons({ ideal: [6, 7, 8, 9], good: [12, 1] }),
    minNights: 2,
    idealNights: [2, 3],
    dailyCostFloor: VALUE(),
    connections: [
      { to: "galapagos", hours: 2, mode: "air" },
      { to: "bogota", hours: 1.5, mode: "air" },
    ],
    tags: ["culture", "history", "nature", "scenic"],
    accommodationAvailable: ["hostel", "guesthouse", "hotel", "boutique"],
  },
  {
    slug: "galapagos",
    name: "Galápagos Islands",
    country: "Ecuador",
    region: "ecuador",
    coords: [-0.74, -90.31],
    seasonality: seasons({ ideal: [12, 1, 2, 3, 4, 5], good: [6, 7, 8, 9, 10, 11] }),
    minNights: 4,
    idealNights: [4, 7],
    dailyCostFloor: PREMIUM(),
    connections: [{ to: "quito", hours: 2, mode: "air" }],
    tags: ["wildlife", "nature", "beach", "adventure"],
    accommodationAvailable: ["guesthouse", "hotel", "boutique", "lodge", "resort"],
  },
  // ---- Chile ----
  {
    slug: "santiago",
    name: "Santiago",
    country: "Chile",
    region: "chile",
    coords: [-33.45, -70.67],
    seasonality: seasons({ ideal: [10, 11, 12, 1, 2, 3, 4], good: [5, 9] }),
    minNights: 2,
    idealNights: [2, 3],
    dailyCostFloor: MID(),
    connections: [
      { to: "mendoza", hours: 1, mode: "air" },
      { to: "atacama", hours: 2, mode: "air" },
      { to: "buenos_aires", hours: 2, mode: "air" },
    ],
    tags: ["food_wine", "culture", "scenic", "nature"],
    accommodationAvailable: ["hostel", "guesthouse", "apartment", "hotel", "boutique"],
  },
  {
    slug: "atacama",
    name: "Atacama Desert",
    country: "Chile",
    region: "chile",
    coords: [-22.91, -68.2],
    seasonality: seasons({ ideal: [3, 4, 5, 9, 10, 11], good: [6, 7, 8], avoid: [] }),
    minNights: 3,
    idealNights: [3, 4],
    dailyCostFloor: HIGH(),
    connections: [
      { to: "santiago", hours: 2, mode: "air" },
      { to: "uyuni", hours: 10, mode: "road" },
    ],
    tags: ["adventure", "nature", "scenic", "wellness"],
    accommodationAvailable: ["guesthouse", "hotel", "boutique", "lodge"],
  },
  // ---- Bolivia ----
  {
    slug: "uyuni",
    name: "Uyuni Salt Flats",
    country: "Bolivia",
    region: "bolivia",
    coords: [-20.46, -66.83],
    seasonality: seasons({ ideal: [5, 6, 7, 8, 9, 10], good: [4, 11] }),
    minNights: 1,
    idealNights: [1, 3],
    dailyCostFloor: VALUE(),
    connections: [{ to: "atacama", hours: 10, mode: "road" }],
    tags: ["scenic", "adventure", "nature", "wildlife"],
    accommodationAvailable: ["guesthouse", "hotel", "lodge"],
  },
  // ---- Portugal ----
  {
    slug: "lisbon",
    name: "Lisbon",
    country: "Portugal",
    region: "portugal",
    coords: [38.72, -9.14],
    seasonality: seasons({ ideal: [4, 5, 6, 9, 10], good: [3, 7, 8] }),
    minNights: 2,
    idealNights: [2, 4],
    dailyCostFloor: MID(),
    connections: [
      { to: "porto", hours: 3, mode: "rail" },
      { to: "madrid", hours: 1.3, mode: "air" },
      { to: "barcelona", hours: 2, mode: "air" },
    ],
    tags: ["culture", "food_wine", "history", "scenic", "nightlife"],
    accommodationAvailable: ["hostel", "guesthouse", "apartment", "hotel", "boutique"],
  },
  {
    slug: "porto",
    name: "Porto",
    country: "Portugal",
    region: "portugal",
    coords: [41.16, -8.63],
    seasonality: seasons({ ideal: [4, 5, 6, 9, 10], good: [3, 7, 8] }),
    minNights: 2,
    idealNights: [2, 3],
    dailyCostFloor: VALUE(),
    connections: [
      { to: "lisbon", hours: 3, mode: "rail" },
      { to: "madrid", hours: 1.3, mode: "air" },
    ],
    tags: ["food_wine", "culture", "history", "scenic"],
    accommodationAvailable: ["hostel", "guesthouse", "apartment", "hotel", "boutique"],
  },
  // ---- Spain ----
  {
    slug: "madrid",
    name: "Madrid",
    country: "Spain",
    region: "spain",
    coords: [40.42, -3.7],
    seasonality: seasons({ ideal: [4, 5, 6, 9, 10], avoid: [7, 8] }),
    minNights: 2,
    idealNights: [2, 4],
    dailyCostFloor: MID(),
    connections: [
      { to: "barcelona", hours: 2.5, mode: "rail" },
      { to: "lisbon", hours: 1.3, mode: "air" },
      { to: "porto", hours: 1.3, mode: "air" },
    ],
    tags: ["art", "culture", "food_wine", "nightlife", "history"],
    accommodationAvailable: ["hostel", "guesthouse", "apartment", "hotel", "boutique"],
  },
  {
    slug: "barcelona",
    name: "Barcelona",
    country: "Spain",
    region: "spain",
    coords: [41.39, 2.17],
    seasonality: seasons({ ideal: [5, 6, 9, 10], good: [7, 8] }),
    minNights: 2,
    idealNights: [2, 4],
    dailyCostFloor: MID(),
    connections: [
      { to: "madrid", hours: 2.5, mode: "rail" },
      { to: "lisbon", hours: 2, mode: "air" },
      { to: "rome", hours: 1.7, mode: "air" },
      { to: "paris", hours: 1.7, mode: "air" },
    ],
    tags: ["art", "beach", "culture", "food_wine", "nightlife"],
    accommodationAvailable: ["hostel", "guesthouse", "apartment", "hotel", "boutique"],
  },
  // ---- Italy ----
  {
    slug: "rome",
    name: "Rome",
    country: "Italy",
    region: "italy",
    coords: [41.9, 12.5],
    seasonality: seasons({ ideal: [4, 5, 6, 9, 10], avoid: [7, 8] }),
    minNights: 2,
    idealNights: [3, 4],
    dailyCostFloor: HIGH(),
    connections: [
      { to: "florence", hours: 1.5, mode: "rail" },
      { to: "barcelona", hours: 1.7, mode: "air" },
      { to: "paris", hours: 2, mode: "air" },
    ],
    tags: ["history", "art", "food_wine", "culture"],
    accommodationAvailable: ["hostel", "guesthouse", "apartment", "hotel", "boutique"],
  },
  {
    slug: "florence",
    name: "Florence & Tuscany",
    country: "Italy",
    region: "italy",
    coords: [43.77, 11.26],
    seasonality: seasons({ ideal: [4, 5, 6, 9, 10], avoid: [8] }),
    minNights: 2,
    idealNights: [2, 3],
    dailyCostFloor: HIGH(),
    connections: [{ to: "rome", hours: 1.5, mode: "rail" }],
    tags: ["art", "history", "food_wine", "scenic", "culture"],
    accommodationAvailable: ["guesthouse", "apartment", "hotel", "boutique"],
  },
  // ---- France ----
  {
    slug: "paris",
    name: "Paris",
    country: "France",
    region: "france",
    coords: [48.86, 2.35],
    seasonality: seasons({ ideal: [4, 5, 6, 9, 10], good: [7, 8] }),
    minNights: 2,
    idealNights: [3, 4],
    dailyCostFloor: HIGH(),
    connections: [
      { to: "barcelona", hours: 1.7, mode: "air" },
      { to: "rome", hours: 2, mode: "air" },
    ],
    tags: ["art", "culture", "food_wine", "history", "shopping"],
    accommodationAvailable: ["guesthouse", "apartment", "hotel", "boutique"],
  },
  // ---- Morocco ----
  {
    slug: "marrakech",
    name: "Marrakech",
    country: "Morocco",
    region: "morocco",
    coords: [31.63, -7.99],
    seasonality: seasons({ ideal: [3, 4, 5, 10, 11], good: [6, 9], avoid: [7, 8] }),
    minNights: 2,
    idealNights: [2, 4],
    dailyCostFloor: VALUE(),
    connections: [{ to: "paris", hours: 3.5, mode: "air" }],
    tags: ["culture", "history", "food_wine", "adventure", "scenic", "shopping"],
    accommodationAvailable: ["guesthouse", "hotel", "boutique", "lodge", "resort", "villa"],
  },
  // ---- South Africa ----
  {
    slug: "cape_town",
    name: "Cape Town",
    country: "South Africa",
    region: "south-africa",
    coords: [-33.92, 18.42],
    seasonality: seasons({ ideal: [11, 12, 1, 2, 3], good: [10, 4], avoid: [6, 7, 8] }),
    minNights: 3,
    idealNights: [3, 5],
    dailyCostFloor: MID(),
    connections: [],
    tags: ["nature", "food_wine", "beach", "adventure", "wildlife", "scenic"],
    accommodationAvailable: ["guesthouse", "apartment", "hotel", "boutique", "lodge", "resort", "villa"],
  },
  // ---- Japan ----
  {
    slug: "tokyo",
    name: "Tokyo",
    country: "Japan",
    region: "japan",
    coords: [35.68, 139.69],
    seasonality: seasons({ ideal: [3, 4, 10, 11], good: [5, 9], avoid: [7, 8] }),
    minNights: 3,
    idealNights: [3, 5],
    dailyCostFloor: HIGH(),
    connections: [{ to: "kyoto", hours: 2.3, mode: "rail" }],
    tags: ["culture", "food_wine", "art", "nightlife", "shopping"],
    accommodationAvailable: ["hostel", "guesthouse", "apartment", "hotel", "boutique"],
  },
  {
    slug: "kyoto",
    name: "Kyoto",
    country: "Japan",
    region: "japan",
    coords: [35.01, 135.77],
    seasonality: seasons({ ideal: [3, 4, 10, 11], good: [5, 9], avoid: [7, 8] }),
    minNights: 2,
    idealNights: [2, 4],
    dailyCostFloor: HIGH(),
    connections: [{ to: "tokyo", hours: 2.3, mode: "rail" }],
    tags: ["history", "culture", "art", "wellness", "scenic"],
    accommodationAvailable: ["guesthouse", "apartment", "hotel", "boutique"],
  },
  // ---- Thailand ----
  {
    slug: "bangkok",
    name: "Bangkok",
    country: "Thailand",
    region: "thailand",
    coords: [13.76, 100.5],
    seasonality: seasons({ ideal: [11, 12, 1, 2], good: [3], avoid: [4, 5] }),
    minNights: 2,
    idealNights: [2, 3],
    dailyCostFloor: CHEAP(),
    connections: [{ to: "bali", hours: 4, mode: "air" }],
    tags: ["culture", "food_wine", "nightlife", "history", "shopping", "wellness"],
    accommodationAvailable: ["hostel", "guesthouse", "apartment", "hotel", "boutique", "resort"],
  },
  // ---- Indonesia ----
  {
    slug: "bali",
    name: "Bali",
    country: "Indonesia",
    region: "indonesia",
    coords: [-8.34, 115.09],
    seasonality: seasons({ ideal: [4, 5, 6, 7, 8, 9, 10], good: [3, 11] }),
    minNights: 4,
    idealNights: [5, 8],
    dailyCostFloor: VALUE(),
    connections: [{ to: "bangkok", hours: 4, mode: "air" }],
    tags: ["beach", "wellness", "nature", "adventure", "culture", "scenic"],
    accommodationAvailable: ["hostel", "guesthouse", "apartment", "hotel", "boutique", "resort", "villa", "lodge"],
  },
  // ---- Iceland ----
  {
    slug: "reykjavik",
    name: "Reykjavík & Ring Road",
    country: "Iceland",
    region: "iceland",
    coords: [64.15, -21.94],
    seasonality: seasons({ ideal: [6, 7, 8], good: [5, 9] }),
    minNights: 4,
    idealNights: [4, 7],
    dailyCostFloor: PREMIUM(),
    connections: [],
    tags: ["nature", "scenic", "adventure", "wellness"],
    accommodationAvailable: ["guesthouse", "apartment", "hotel", "boutique", "lodge"],
  },
];

/* ------------------------------ accessors ------------------------------ */

export const DEST_BY_SLUG: Record<string, Destination> = Object.fromEntries(
  DESTINATIONS.map((d) => [d.slug, d]),
);

export function getDestination(slug: string): Destination | undefined {
  return DEST_BY_SLUG[slug];
}

export function destinationName(slug: string): string {
  return DEST_BY_SLUG[slug]?.name ?? slug;
}
