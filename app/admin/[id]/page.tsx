import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin-auth";
import { getLead } from "@/lib/leads";
import { researchTravel } from "@/lib/travel";
import type { FlightOption, HotelOption, CarOption, SearchLink } from "@/lib/travel";
import { destinationName } from "@/lib/data/destinations";
import { TIER_META } from "@/lib/logic/budget";
import { cn } from "@/lib/cn";

export const dynamic = "force-dynamic";

const money = (n: number) => `$${Math.round(n).toLocaleString()}`;

export default async function LeadDetail({ params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) redirect("/admin");
  const { id } = await params;
  const lead = await getLead(id);
  if (!lead) notFound();

  const b = lead.brief;
  const review = lead.review;
  const research = await researchTravel(b);
  const flightsLive = research.flights.some((f) => !f.sample);
  const dests = b.destinations.openToSuggestions
    ? "Open to suggestions"
    : b.destinations.selected.map(destinationName).join(", ");

  return (
    <main className="mx-auto w-full max-w-[900px] px-5 py-10">
      <Link href="/admin" className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">
        ← All leads
      </Link>

      {/* header */}
      <div className="mt-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-serif text-[2.25rem] leading-none text-ink">{lead.name}</h1>
            <span
              className={cn(
                "tabular rounded-full px-2 py-0.5 text-[11px] font-medium",
                lead.qualified ? "bg-moss/12 text-moss" : "bg-ink/6 text-muted",
              )}
            >
              {lead.qualified ? "qualified" : "nurture"} · {lead.score}
            </span>
          </div>
          <p className="mt-2 text-sm text-muted">
            <a href={`mailto:${lead.email}`} className="underline-offset-4 hover:text-ink hover:underline">
              {lead.email}
            </a>
            {b.contact?.phone && ` · ${b.contact.phone}`}
          </p>
        </div>
        <time className="tabular text-xs text-muted">{new Date(lead.createdAt).toLocaleString()}</time>
      </div>

      {/* brief facts */}
      <Section title="The brief">
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <Fact label="Destinations" value={dests} />
          <Fact label="When" value={whenLabel(b)} />
          <Fact label="Length" value={`${b.duration.nights} nights (${b.duration.flexibility})`} />
          <Fact label="Pace" value={b.pace} />
          <Fact
            label="Budget"
            value={`${b.budget.currency} ${b.budget.perPerson.toLocaleString()}/pp × ${b.budget.travelers} · ${TIER_META[b.budget.tier].label} · flights ${b.budget.includesFlights ? "incl" : "excl"}`}
          />
          <Fact label="Stays" value={`${b.accommodation.types.join(", ")} · ${b.accommodation.priority}`} />
          <Fact label="Interests" value={b.activities.categories.join(", ") || "—"} />
          <Fact label="Must do" value={b.activities.mustDo.join("; ") || "—"} />
          <Fact label="Avoid" value={b.activities.avoid.join("; ") || "—"} />
        </div>
      </Section>

      {/* AI read */}
      <Section title="AI read">
        {review ? (
          <div className="rounded-xl border border-hairline bg-surface p-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-serif text-lg text-ink">{review.headline}</span>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[11px] font-medium",
                  review.fit === "exploratory" ? "bg-clay/10 text-clay" : "bg-moss/12 text-moss",
                )}
              >
                {review.fit} fit
              </span>
            </div>
            <p className="mt-2 text-sm text-ink">{review.profile}</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <MiniList label="Would love" tone="moss" items={review.loves} />
              <MiniList label="Watch-outs" tone="clay" items={review.watchouts} />
            </div>
            <p className="mt-3 text-sm">
              <span className="text-muted">Angle:</span> <span className="text-ink">{review.pitchAngle}</span>
            </p>
          </div>
        ) : (
          <p className="text-sm text-muted">
            No AI review — set <span className="tabular">GOOGLE_GENERATIVE_AI_API_KEY</span> to enable.
          </p>
        )}
      </Section>

      {/* travel research */}
      <Section
        title="Travel research"
        aside={
          <span className="tabular text-[11px] text-muted">
            links + budget: live{flightsLive ? " · flights: Travelpayouts" : ""} · stays/cars: sample
          </span>
        }
      >
        {/* budget */}
        <div className="rounded-xl border border-hairline bg-surface p-5">
          <h3 className="text-sm font-medium text-ink">Estimated budget</h3>
          <div className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2">
            <Line label="Flights (est.)" value={money(research.budget.flightsPerPerson)} />
            <Line label="Lodging" value={money(research.budget.lodgingPerPerson)} />
            <Line label="Ground & transfers" value={money(research.budget.groundPerPerson)} />
            <Line label="Food & activities" value={money(research.budget.activitiesPerPerson)} />
          </div>
          <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2 border-t border-hairline pt-3">
            <span className="text-sm text-muted">Per person</span>
            <span className="tabular text-2xl text-moss">{money(research.budget.perPerson)}</span>
          </div>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-sm text-muted">Trip total × {research.budget.travelers}</span>
            <span className="tabular text-lg text-ink">{money(research.budget.tripTotal)}</span>
          </div>
          <p className="mt-2 text-xs text-muted">{research.budget.note}</p>
        </div>

        {/* booking links */}
        {research.links.length > 0 && (
          <div className="mt-4">
            <h3 className="mb-2 text-sm font-medium text-ink">Booking links</h3>
            <div className="flex flex-wrap gap-2">
              {research.links.map((l) => (
                <BookingLink key={l.url} link={l} />
              ))}
            </div>
          </div>
        )}

        {/* flights */}
        {research.flights.length > 0 && (
          <Subsection title="Flights">
            {research.flights.map((f) => (
              <FlightCard key={f.id} f={f} />
            ))}
          </Subsection>
        )}

        {/* hotels */}
        {research.hotels.length > 0 && (
          <Subsection title="Stays">
            {research.hotels.map((h) => (
              <HotelCard key={h.id} h={h} />
            ))}
          </Subsection>
        )}

        {/* cars */}
        {research.cars.length > 0 && (
          <Subsection title="Cars">
            {research.cars.map((c) => (
              <CarCard key={c.id} c={c} />
            ))}
          </Subsection>
        )}
      </Section>
    </main>
  );
}

/* ------------------------------ layout bits ------------------------------ */

function Section({ title, aside, children }: { title: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-xs font-medium uppercase tracking-wider text-muted">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Subsection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-5">
      <h3 className="mb-2 text-sm font-medium text-ink">{title}</h3>
      <div className="grid gap-2">{children}</div>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wider text-muted">{label}</div>
      <div className="text-sm text-ink">{value}</div>
    </div>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <span className="text-sm text-muted">{label}</span>
      <span className="tabular text-sm text-ink">{value}</span>
    </div>
  );
}

function MiniList({ label, items, tone }: { label: string; items: string[]; tone: "moss" | "clay" }) {
  if (items.length === 0) return null;
  return (
    <div>
      <div className={cn("mb-1 text-xs font-medium", tone === "moss" ? "text-moss" : "text-clay")}>{label}</div>
      <ul className="space-y-1">
        {items.map((it, i) => (
          <li key={i} className="text-sm text-ink">
            {it}
          </li>
        ))}
      </ul>
    </div>
  );
}

function SampleTag() {
  return (
    <span className="tabular rounded bg-clay/10 px-1.5 py-0.5 text-[10px] font-medium uppercase text-clay">
      sample
    </span>
  );
}

function ExtLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="shrink-0 rounded-full border border-hairline px-3 py-1.5 text-xs font-medium text-moss transition-colors hover:border-moss"
    >
      {children}
    </a>
  );
}

function BookingLink({ link }: { link: SearchLink }) {
  return (
    <a
      href={link.url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-surface px-3 py-1.5 text-xs text-ink transition-colors hover:border-moss"
    >
      <span className="text-muted">{link.provider}</span>
      {link.label} <span className="text-moss">↗</span>
    </a>
  );
}

function FlightCard({ f }: { f: FlightOption }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-hairline bg-surface p-4">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-medium text-ink">{f.carrier}</span>
          {f.sample && <SampleTag />}
        </div>
        <div className="tabular mt-0.5 text-xs text-muted">
          → {f.toCity} · {f.stops === 0 ? "nonstop" : `${f.stops} stop`} · ~{f.durationHours}h
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span className="tabular text-lg text-ink">{money(f.priceUSD)}</span>
        <ExtLink href={f.bookingUrl}>Search ↗</ExtLink>
      </div>
    </div>
  );
}

function HotelCard({ h }: { h: HotelOption }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-hairline bg-surface p-4">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="truncate font-medium text-ink">{h.name}</span>
          {h.sample && <SampleTag />}
        </div>
        <div className="tabular mt-0.5 text-xs text-muted">
          {h.city} · {"★".repeat(h.stars)} · {h.rating.toFixed(1)}/10 · {money(h.nightlyUSD)}/night
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span className="tabular text-lg text-ink">{money(h.totalUSD)}</span>
        <ExtLink href={h.bookingUrl}>Book ↗</ExtLink>
      </div>
    </div>
  );
}

function CarCard({ c }: { c: CarOption }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-hairline bg-surface p-4">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-medium text-ink">
            {c.vendor} · {c.category}
          </span>
          {c.sample && <SampleTag />}
        </div>
        <div className="tabular mt-0.5 text-xs text-muted">
          {c.city} · {money(c.perDayUSD)}/day · {c.days} days
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span className="tabular text-lg text-ink">{money(c.totalUSD)}</span>
        <ExtLink href={c.bookingUrl}>Search ↗</ExtLink>
      </div>
    </div>
  );
}

function whenLabel(b: { when: import("@/lib/schema").When }): string {
  const w = b.when;
  if (w.mode === "exact") return `${w.startDate} → ${w.endDate}`;
  if (w.mode === "month") return `Months ${w.months?.join(", ")}${w.year ? ` ${w.year}` : ""}`;
  return `Flexible${w.year ? ` ${w.year}` : ""}`;
}
