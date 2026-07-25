// Curated departure-city catalog for flight search (Travelpayouts needs an
// IATA origin code). Seeded with common markets for this catalog's
// destinations — extend as the traveler base grows, same spirit as
// destinations.ts (seed what you sell, not an exhaustive airport list).

export type OriginCity = {
  code: string; // IATA city/airport code Travelpayouts expects
  city: string;
  country: string;
};

export const ORIGIN_CITIES: OriginCity[] = [
  { code: "BOG", city: "Bogotá", country: "Colombia" },
  { code: "LIM", city: "Lima", country: "Peru" },
  { code: "EZE", city: "Buenos Aires", country: "Argentina" },
  { code: "GRU", city: "São Paulo", country: "Brazil" },
  { code: "SCL", city: "Santiago", country: "Chile" },
  { code: "MEX", city: "Mexico City", country: "Mexico" },
  { code: "MIA", city: "Miami", country: "United States" },
  { code: "NYC", city: "New York", country: "United States" },
  { code: "LAX", city: "Los Angeles", country: "United States" },
  { code: "YTO", city: "Toronto", country: "Canada" },
  { code: "MAD", city: "Madrid", country: "Spain" },
  { code: "LON", city: "London", country: "United Kingdom" },
];

export function originLabel(code: string): string {
  const o = ORIGIN_CITIES.find((c) => c.code === code);
  return o ? `${o.city}` : code;
}
