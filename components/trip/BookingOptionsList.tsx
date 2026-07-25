import type { FlightOption, HotelOption, CarOption } from "@/lib/travel";

const money = (n: number) => `$${Math.round(n).toLocaleString()}`;

function Row({
  title,
  meta,
  price,
  sample,
  href,
}: {
  title: string;
  meta: string;
  price: string;
  sample: boolean;
  href: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-hairline bg-paper/60 p-3.5">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="truncate text-sm font-medium text-ink">{title}</span>
          {sample && (
            <span className="tabular shrink-0 rounded bg-clay/10 px-1.5 py-0.5 text-[10px] font-medium uppercase text-clay">
              sample
            </span>
          )}
        </div>
        <div className="tabular mt-0.5 text-xs text-muted">{meta}</div>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <span className="tabular text-sm text-ink">{price}</span>
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-full border border-hairline px-3 py-1.5 text-xs font-medium text-moss transition-colors hover:border-moss"
        >
          Book ↗
        </a>
      </div>
    </div>
  );
}

export function FlightOptions({ flights }: { flights: FlightOption[] }) {
  if (flights.length === 0) return <EmptyNote what="flight" />;
  return (
    <div className="grid gap-2">
      {flights.map((f) => (
        <Row
          key={f.id}
          title={`${f.carrier} → ${f.toCity}`}
          meta={`${f.stops === 0 ? "nonstop" : `${f.stops} stop${f.stops > 1 ? "s" : ""}`} · ~${f.durationHours}h`}
          price={money(f.priceUSD)}
          sample={f.sample}
          href={f.bookingUrl}
        />
      ))}
    </div>
  );
}

export function HotelOptions({ hotels }: { hotels: HotelOption[] }) {
  if (hotels.length === 0) return <EmptyNote what="hotel" />;
  return (
    <div className="grid gap-2">
      {hotels.map((h) => (
        <Row
          key={h.id}
          title={h.name}
          meta={`${h.city} · ${"★".repeat(h.stars)} · ${money(h.nightlyUSD)}/night`}
          price={money(h.totalUSD)}
          sample={h.sample}
          href={h.bookingUrl}
        />
      ))}
    </div>
  );
}

export function CarOptions({ cars }: { cars: CarOption[] }) {
  if (cars.length === 0) return <EmptyNote what="car" />;
  return (
    <div className="grid gap-2">
      {cars.map((c) => (
        <Row
          key={c.id}
          title={`${c.vendor} · ${c.category}`}
          meta={`${c.city} · ${money(c.perDayUSD)}/day · ${c.days} days`}
          price={money(c.totalUSD)}
          sample={c.sample}
          href={c.bookingUrl}
        />
      ))}
    </div>
  );
}

function EmptyNote({ what }: { what: string }) {
  return <p className="text-sm text-muted">No {what} options to show for this route yet.</p>;
}
