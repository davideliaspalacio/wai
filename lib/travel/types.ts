// Provider-agnostic travel research shapes. A real adapter (Amadeus /
// Travelpayouts / Duffel) fills these the same way the sample provider does.

export type SearchLink = {
  provider: string; // "Booking.com", "Google Flights", "Kayak"…
  label: string;
  url: string;
};

export type FlightOption = {
  id: string;
  carrier: string;
  toCity: string;
  stops: number;
  durationHours: number;
  priceUSD: number;
  bookingUrl: string;
  sample: boolean; // true until a live provider is wired
};

export type HotelOption = {
  id: string;
  name: string;
  city: string;
  stars: number;
  rating: number; // /10
  nightlyUSD: number;
  nights: number;
  totalUSD: number;
  bookingUrl: string;
  sample: boolean;
};

export type CarOption = {
  id: string;
  vendor: string;
  category: string;
  city: string;
  perDayUSD: number;
  days: number;
  totalUSD: number;
  bookingUrl: string;
  sample: boolean;
};

export type BudgetBreakdown = {
  currency: "USD";
  travelers: number;
  nights: number;
  flightsPerPerson: number;
  lodgingPerPerson: number;
  groundPerPerson: number; // transfers + car
  activitiesPerPerson: number;
  perPerson: number;
  tripTotal: number;
  note: string;
};

export type TravelResearch = {
  provider: "sample" | "amadeus" | "travelpayouts" | "duffel";
  generatedAt: string;
  cities: string[];
  links: SearchLink[]; // real, clickable search deep-links
  flights: FlightOption[];
  hotels: HotelOption[];
  cars: CarOption[];
  budget: BudgetBreakdown;
};
