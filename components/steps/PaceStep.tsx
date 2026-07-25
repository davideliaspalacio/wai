"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { StepShell } from "@/components/ui/StepShell";
import { OptionCard } from "@/components/ui/OptionCard";
import { Notice } from "@/components/ui/Notice";
import { useIntake } from "@/lib/store";
import { type Pace } from "@/lib/schema";
import { stepBySlug } from "@/lib/steps";
import { useStepNav } from "./nav";

const meta = stepBySlug("pace")!;

const PACE_RULE: Record<Pace, { divisor: number; label: string; tail: string }> = {
  slow: { divisor: 4, label: "Slow", tail: "deep time in each" },
  balanced: { divisor: 3, label: "Balanced", tail: "a day of transit between" },
  packed: { divisor: 2, label: "Packed", tail: "moving every other day" },
};

function paceStops(pace: Pace, nights: number): number {
  return Math.max(1, Math.floor(nights / PACE_RULE[pace].divisor));
}

export function PaceStep() {
  const saved = useIntake((s) => s.draft.pace);
  const duration = useIntake((s) => s.draft.duration);
  const destinations = useIntake((s) => s.draft.destinations);
  const setPace = useIntake((s) => s.setPace);
  const { backHref, goNext } = useStepNav("pace");
  const router = useRouter();

  const [pace, setPaceLocal] = useState<Pace>(saved ?? "balanced");

  const nights = duration?.nights ?? 7;
  const picked = destinations?.selected.length ?? 0;

  // Conflict: chosen pace can't hold the stops already selected.
  const fits = paceStops(pace, nights);
  const conflict = picked > 0 && picked > fits;

  return (
    <StepShell
      stepIndex={meta.index}
      title="What pace feels right?"
      helper="We ask because pace changes how many places fit — and how much of the trip is spent in transit."
      back={{ href: backHref }}
      primary={{
        label: meta.cta,
        onClick: () => {
          setPace(pace);
          goNext();
        },
      }}
      notice={
        conflict ? (
          <Notice
            tone="warning"
            actions={[{ label: "Adjust stops", onClick: () => router.push("/plan/destinations") }]}
          >
            You picked {picked} stops for {nights} nights — that&apos;s more than a{" "}
            {PACE_RULE[pace].label.toLowerCase()} pace holds ({fits}). Keep it as a
            faster trip, or drop a stop.
          </Notice>
        ) : undefined
      }
    >
      <div className="grid gap-3">
        {(Object.keys(PACE_RULE) as Pace[]).map((p) => {
          const stops = paceStops(p, nights);
          return (
            <OptionCard
              key={p}
              mode="single"
              title={PACE_RULE[p].label}
              description={`Around ${stops} stop${stops === 1 ? "" : "s"}, ${PACE_RULE[p].tail}`}
              meta={`${PACE_RULE[p].divisor}+ nts/stop`}
              selected={pace === p}
              onSelect={() => setPaceLocal(p)}
            />
          );
        })}
      </div>
    </StepShell>
  );
}
