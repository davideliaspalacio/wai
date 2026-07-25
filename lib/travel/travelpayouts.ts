import type { TripBrief } from "../schema";
import type { FlightOption } from "./types";
import { tripDates, cleanCity } from "./links";
import { getDestination, destinationName } from "../data/destinations";

// Travelpayouts / Aviasales Flight Data API (verified live with the token).
// Hotels data needs a separate program approval, so stays stay sample for now.

export function hasTravelpayouts(): boolean {
  return !!process.env.TRAVELPAYOUTS_TOKEN;
}

function marker(): string | undefined {
  return process.env.TRAVELPAYOUTS_MARKER || undefined;
}

/** Destination slug → IATA city code for the flight search. */
const DEST_IATA: Record<string, string> = {
  lima: "LIM", cusco: "CUZ", arequipa: "AQP", buenos_aires: "BUE", mendoza: "MDZ",
  el_calafate: "FTE", bariloche: "BRC", rio_de_janeiro: "RIO", iguazu: "IGU",
  cartagena: "CTG", bogota: "BOG", quito: "UIO", galapagos: "GPS", santiago: "SCL",
  atacama: "CJC", uyuni: "UYU", lisbon: "LIS", porto: "OPO", madrid: "MAD",
  barcelona: "BCN", rome: "ROM", florence: "FLR", paris: "PAR", marrakech: "RAK",
  cape_town: "CPT", tokyo: "TYO", kyoto: "OSA", bangkok: "BKK", bali: "DPS", reykjavik: "REK",
};

const AIRLINES: Record<string, string> = {
  FI: "Icelandair", TP: "TAP", IB: "Iberia", LA: "LATAM", JJ: "LATAM", AV: "Avianca",
  AA: "American", UA: "United", DL: "Delta", AF: "Air France", BA: "British Airways",
  KL: "KLM", LH: "Lufthansa", AZ: "ITA", UX: "Air Europa", CM: "Copa", AR: "Aerolíneas",
  AD: "Azul", G3: "GOL", VY: "Vueling", FR: "Ryanair", U2: "easyJet", TK: "Turkish",
  QR: "Qatar", EK: "Emirates", IB6: "Iberia",
};

/** Departure month (YYYY-MM) the flight search should target. */
function departMonth(brief: TripBrief): string {
  const d = tripDates(brief);
  if (d) return d.checkin.slice(0, 7);
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 3, 1))
    .toISOString()
    .slice(0, 7);
}

/** Live cheapest flights per selected city from the lead's origin (falls back to TP_ORIGIN). */
export async function tpFlights(brief: TripBrief): Promise<FlightOption[]> {
  const token = process.env.TRAVELPAYOUTS_TOKEN;
  if (!token) return [];
  const origin = (brief.budget.origin || process.env.TP_ORIGIN || "NYC").toUpperCase();
  const dep = departMonth(brief);
  const mk = marker();
  const slugs = brief.destinations.selected.slice(0, 3);

  const perCity = await Promise.all(
    slugs.map(async (slug) => {
      const dest = DEST_IATA[slug];
      if (!dest) return [];
      const city = cleanCity(getDestination(slug)?.name ?? destinationName(slug));
      const url =
        `https://api.travelpayouts.com/aviasales/v3/prices_for_dates` +
        `?origin=${origin}&destination=${dest}&departure_at=${dep}` +
        `&currency=usd&limit=2&sorting=price&unique=false&token=${token}`;
      try {
        const res = await fetch(url, { headers: { Accept: "application/json" }, cache: "no-store" });
        if (!res.ok) return [];
        const json = (await res.json()) as { data?: unknown[] };
        const data = Array.isArray(json.data) ? json.data : [];
        return data.slice(0, 2).map((raw, i): FlightOption => {
          const f = raw as Record<string, unknown>;
          const code = String(f.airline ?? "—");
          const link =
            typeof f.link === "string"
              ? `https://www.aviasales.com${f.link}${mk ? `&marker=${mk}` : ""}`
              : `https://www.aviasales.com/search/${origin}${dest}`;
          return {
            id: `tp-${dest}-${f.flight_number ?? i}`,
            carrier: `${AIRLINES[code] ?? code} · from ${origin}`,
            toCity: city,
            stops: Number(f.transfers ?? 0),
            durationHours: Math.round(Number(f.duration ?? 0) / 60),
            priceUSD: Math.round(Number(f.price ?? 0)),
            bookingUrl: link,
            sample: false, // live Travelpayouts data
          };
        });
      } catch {
        return [];
      }
    }),
  );

  return perCity.flat();
}
