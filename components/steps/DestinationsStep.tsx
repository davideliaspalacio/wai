"use client";

import { useMemo, useState } from "react";
import { StepShell } from "@/components/ui/StepShell";
import { OptionCard } from "@/components/ui/OptionCard";
import { Notice } from "@/components/ui/Notice";
import { useIntake } from "@/lib/store";
import { stepBySlug } from "@/lib/steps";
import { useStepNav } from "./nav";
import { rankDestinations, groupByBand, type RankedDestination } from "@/lib/logic/ranking";
import { maxStops, checkFeasibility, pairsWellWith, proximityScore } from "@/lib/logic/feasibility";
import { destinationName } from "@/lib/data/destinations";

const meta = stepBySlug("destinations")!;

export function DestinationsStep() {
  const when = useIntake((s) => s.draft.when);
  const duration = useIntake((s) => s.draft.duration);
  const saved = useIntake((s) => s.draft.destinations);
  const setDestinations = useIntake((s) => s.setDestinations);
  const { backHref, goNext } = useStepNav("destinations");

  const [selected, setSelected] = useState<string[]>(saved?.selected ?? []);

  const nights = duration?.nights ?? 7;
  const cap = maxStops(nights);
  const atCap = selected.length >= cap;

  const grouped = useMemo(() => {
    if (!when || !duration) return { best: [], also: [], later: [] };
    return groupByBand(rankDestinations(when, duration));
  }, [when, duration]);

  const feasibility = useMemo(
    () => checkFeasibility(selected, nights),
    [selected, nights],
  );

  if (!when || !duration) return null; // guard will redirect

  function toggle(slug: string) {
    setSelected((prev) =>
      prev.includes(slug)
        ? prev.filter((s) => s !== slug)
        : prev.length < cap
          ? [...prev, slug]
          : prev,
    );
  }

  // Order a band: selected first (in pick order), then unselected — by
  // proximity to the selection once something is picked, else by rank.
  function orderBand(list: RankedDestination[]): RankedDestination[] {
    const inList = (slug: string) => list.some((d) => d.slug === slug);
    const pickedHere = selected.filter(inList).map((s) => list.find((d) => d.slug === s)!);
    const rest = list.filter((d) => !selected.includes(d.slug));
    if (selected.length > 0) {
      rest.sort((a, b) => proximityScore(selected, a.slug) - proximityScore(selected, b.slug));
    }
    return [...pickedHere, ...rest];
  }

  function renderCard(d: RankedDestination) {
    const isSelected = selected.includes(d.slug);
    const pair = !isSelected ? pairsWellWith(selected, d.slug) : { pairs: false };
    const disabled = !isSelected && atCap;
    return (
      <OptionCard
        key={d.slug}
        mode="multi"
        title={d.name}
        description={d.country}
        meta={`${d.idealNights[0]}–${d.idealNights[1]} nts`}
        badge={pair.pairs ? "pairs well" : undefined}
        selected={isSelected}
        disabled={disabled}
        reason={disabled ? `That's your limit of ${cap} for ${nights} nights — remove one to swap.` : undefined}
        onSelect={() => toggle(d.slug)}
      />
    );
  }

  const canContinue = selected.length >= 1;

  return (
    <StepShell
      stepIndex={meta.index}
      title="Where do you want to go?"
      helper={`Only places that work for your dates are shown. You can fit up to ${cap} stop${cap === 1 ? "" : "s"} in ${nights} nights.`}
      back={{ href: backHref }}
      secondary={{
        label: "Not sure — suggest for me",
        onClick: () => {
          setDestinations({ selected: [], openToSuggestions: true });
          goNext();
        },
      }}
      primary={{
        label: meta.cta,
        disabled: !canContinue,
        onClick: () => {
          setDestinations({ selected, openToSuggestions: false });
          goNext();
        },
      }}
      notice={
        feasibility.transferWarn ? (
          <Notice tone="warning">
            These stops add up to a lot of moving — roughly{" "}
            <span className="tabular">{Math.round(feasibility.effectiveTransferHours)}h</span>{" "}
            of transfers across {nights} nights. Keep them, or drop a stop to slow
            things down.
          </Notice>
        ) : undefined
      }
    >
      <div className="tabular mb-6 text-sm text-muted">
        {selected.length} of {cap} selected
      </div>

      {selected.length > 0 && (
        <p className="mb-6 text-sm text-muted">
          {selected.map(destinationName).join(" → ")}
        </p>
      )}

      <Band title="Best for your dates" list={orderBand(grouped.best)} render={renderCard} />
      <Band title="Also works" list={orderBand(grouped.also)} render={renderCard} />

      {grouped.later.length > 0 && (
        <details className="mt-8 border-t border-hairline pt-4">
          <summary className="cursor-pointer text-sm text-muted marker:text-muted">
            Better another time ({grouped.later.length})
          </summary>
          <div className="mt-4 grid gap-3">
            {grouped.later.map((d) => (
              <OptionCard
                key={d.slug}
                mode="multi"
                title={d.name}
                description={d.country}
                disabled
                reason={d.reason}
              />
            ))}
          </div>
        </details>
      )}
    </StepShell>
  );
}

function Band({
  title,
  list,
  render,
}: {
  title: string;
  list: RankedDestination[];
  render: (d: RankedDestination) => React.ReactNode;
}) {
  if (list.length === 0) return null;
  return (
    <section className="mb-8">
      <h2 className="mb-3 text-xs font-medium uppercase tracking-wider text-muted">
        {title}
      </h2>
      <div className="grid gap-3">{list.map(render)}</div>
    </section>
  );
}
