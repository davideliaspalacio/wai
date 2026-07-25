import type { TripBrief } from "../schema";
import { getDestination, destinationName } from "../data/destinations";
import type { SearchLink } from "./types";

/** "Cusco & Machu Picchu" → "Cusco"; "Florence & Tuscany" → "Florence". */
export function cleanCity(name: string): string {
  return name.split(/ [&(]/)[0].trim();
}

function iso(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Representative check-in/out for the trip, or null when fully flexible. */
export function tripDates(brief: TripBrief): { checkin: string; checkout: string } | null {
  const nights = brief.duration.nights;
  const w = brief.when;
  if (w.mode === "exact" && w.startDate && w.endDate) {
    return { checkin: w.startDate, checkout: w.endDate };
  }
  if (w.mode === "month" && w.months?.length) {
    const month = Math.min(...w.months);
    const now = new Date();
    const year = w.year ?? (month - 1 >= now.getMonth() ? now.getFullYear() : now.getFullYear() + 1);
    const checkin = new Date(Date.UTC(year, month - 1, 15));
    const checkout = new Date(checkin);
    checkout.setUTCDate(checkout.getUTCDate() + nights);
    return { checkin: iso(checkin), checkout: iso(checkout) };
  }
  return null; // flexible — link without dates
}

export function bookingHotelUrl(
  city: string,
  adults: number,
  dates: { checkin: string; checkout: string } | null,
): string {
  const p = new URLSearchParams({ ss: city, group_adults: String(adults), no_rooms: "1" });
  if (dates) {
    p.set("checkin", dates.checkin);
    p.set("checkout", dates.checkout);
  }
  return `https://www.booking.com/searchresults.html?${p.toString()}`;
}

export function googleFlightsUrl(city: string): string {
  return `https://www.google.com/travel/flights?q=${encodeURIComponent(`flights to ${city}`)}`;
}

export function carUrl(city: string): string {
  return `https://www.google.com/search?q=${encodeURIComponent(`car rental ${city}`)}`;
}

/** Hotellook (Travelpayouts) hotel meta-search — monetizable with a marker. */
export function hotellookUrl(
  city: string,
  adults: number,
  dates: { checkin: string; checkout: string } | null,
): string {
  const p = new URLSearchParams({ destination: city, adults: String(adults), currency: "usd" });
  if (dates) {
    p.set("checkIn", dates.checkin);
    p.set("checkOut", dates.checkout);
  }
  const marker = process.env.TRAVELPAYOUTS_MARKER;
  if (marker) p.set("marker", marker);
  return `https://search.hotellook.com/?${p.toString()}`;
}

/** Real, clickable search deep-links per selected city (spec: booking links). */
export function buildLinks(brief: TripBrief): SearchLink[] {
  const dates = tripDates(brief);
  const adults = Math.max(1, brief.budget.travelers);
  const links: SearchLink[] = [];

  // Route hotel links through Hotellook (Travelpayouts) when configured — it's
  // monetizable with a marker — otherwise fall back to Booking.com.
  const useHotellook = !!process.env.TRAVELPAYOUTS_TOKEN;

  const slugs = brief.destinations.selected;
  for (const slug of slugs) {
    const city = cleanCity(getDestination(slug)?.name ?? destinationName(slug));
    links.push(
      useHotellook
        ? { provider: "Hotellook", label: `Hotels in ${city}`, url: hotellookUrl(city, adults, dates) }
        : { provider: "Booking.com", label: `Hotels in ${city}`, url: bookingHotelUrl(city, adults, dates) },
      { provider: "Google Flights", label: `Flights to ${city}`, url: googleFlightsUrl(city) },
      { provider: "Google", label: `Car rental in ${city}`, url: carUrl(city) },
    );
  }
  return links;
}
