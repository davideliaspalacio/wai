"use client";

import { useState } from "react";
import { StepShell } from "@/components/ui/StepShell";
import { useIntake } from "@/lib/store";
import { DurationSchema, type Duration } from "@/lib/schema";
import { stepBySlug } from "@/lib/steps";
import { useStepNav } from "./nav";
import { cn } from "@/lib/cn";

const meta = stepBySlug("duration")!;
const MAX = 30;

const FLEX_OPTIONS: { id: Duration["flexibility"]; label: string }[] = [
  { id: "fixed", label: "These nights exactly" },
  { id: "plus_minus_3", label: "Give or take a few days" },
  { id: "open", label: "Fairly open" },
];

/** Comfortable stop range for a nights count (softer than the hard cap). */
function stopRange(nights: number): string {
  const lo = Math.max(1, Math.floor(nights / 5));
  const hi = Math.max(lo, Math.floor(nights / 4));
  const label = lo === hi ? `${lo} stop${lo === 1 ? "" : "s"}` : `${lo} to ${hi} stops`;
  return label;
}

export function DurationStep() {
  const saved = useIntake((s) => s.draft.duration);
  const setDuration = useIntake((s) => s.setDuration);
  const { backHref, goNext } = useStepNav("duration");

  const [nights, setNights] = useState(saved?.nights ?? 10);
  const [flex, setFlex] = useState<Duration["flexibility"]>(saved?.flexibility ?? "plus_minus_3");

  const candidate: Duration = { nights, flexibility: flex };
  const valid = DurationSchema.safeParse(candidate).success;
  const atMax = nights >= MAX;

  return (
    <StepShell
      stepIndex={meta.index}
      title="How long is the trip?"
      helper="Length sets how many places realistically fit. You can keep it loose."
      back={{ href: backHref }}
      primary={{
        label: meta.cta,
        disabled: !valid,
        onClick: () => {
          setDuration(candidate);
          goNext();
        },
      }}
    >
      {/* live readout */}
      <div className="flex items-baseline gap-3">
        <span className="tabular text-5xl text-ink">
          {nights}
          {atMax ? "+" : ""}
        </span>
        <span className="text-lg text-muted">nights</span>
      </div>
      <p className="mt-2 text-[15px] text-muted">
        {nights < 4
          ? "Short and focused — best kept to a single base."
          : `Comfortable for ${stopRange(nights)} at a relaxed pace.`}
      </p>

      <input
        type="range"
        min={3}
        max={MAX}
        step={1}
        value={nights}
        onChange={(e) => setNights(Number(e.target.value))}
        aria-label="Number of nights"
        aria-valuetext={`${nights}${atMax ? " or more" : ""} nights`}
        className="mt-8 w-full accent-moss"
      />
      <div className="tabular mt-1 flex justify-between text-xs text-muted">
        <span>3</span>
        <span>30+</span>
      </div>

      <fieldset className="mt-10">
        <legend className="text-sm text-muted">How firm is that?</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {FLEX_OPTIONS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFlex(f.id)}
              aria-pressed={flex === f.id}
              className={cn(
                "rounded-full border px-4 py-2 text-sm transition-colors cursor-pointer",
                flex === f.id
                  ? "border-moss bg-moss/8 text-ink"
                  : "border-hairline bg-surface text-muted hover:border-ink/30",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </fieldset>
    </StepShell>
  );
}
