import type { TripBrief } from "@/lib/schema";
import { estimateBudget } from "@/lib/travel/budget";
import { destinationName } from "@/lib/data/destinations";
import { TIER_META } from "@/lib/logic/budget";

/** Traveler-facing recap of their trip + a rough budget estimate. */
export function TripSummary({ brief }: { brief: TripBrief }) {
  const budget = estimateBudget(brief);
  const dests = brief.destinations.openToSuggestions
    ? "We'll suggest the route"
    : brief.destinations.selected.map(destinationName).join(", ");

  return (
    <section className="mt-8 rounded-2xl border border-hairline bg-surface p-6">
      <p className="tabular text-xs uppercase tracking-[0.2em] text-muted">Your trip</p>

      <div className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2">
        <Fact label="Where" value={dests} />
        <Fact label="When" value={whenLabel(brief)} />
        <Fact label="Length" value={`${brief.duration.nights} nights`} />
        <Fact label="Style" value={`${TIER_META[brief.budget.tier].label} · ${brief.pace} pace`} />
      </div>

      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2 border-t border-hairline pt-4">
        <span className="text-sm text-muted">Rough estimate</span>
        <span>
          <span className="tabular text-2xl text-moss">
            ~${budget.perPerson.toLocaleString()}
          </span>
          <span className="ml-1 text-sm text-muted">/ person</span>
        </span>
      </div>
      <p className="mt-2 text-xs text-muted">
        A starting figure based on your dates, places, and style — a planner will
        refine it with live pricing.
      </p>
    </section>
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

function whenLabel(brief: TripBrief): string {
  const w = brief.when;
  if (w.mode === "exact") return `${w.startDate} → ${w.endDate}`;
  if (w.mode === "month") {
    const names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${(w.months ?? []).map((m) => names[m - 1]).join(", ")}${w.year ? ` ${w.year}` : ""}`;
  }
  return `Flexible${w.year ? ` ${w.year}` : ""}`;
}
