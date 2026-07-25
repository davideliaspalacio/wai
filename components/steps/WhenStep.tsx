"use client";

import { useState } from "react";
import { StepShell } from "@/components/ui/StepShell";
import { ChoiceGrid } from "@/components/ui/ChoiceGrid";
import { useIntake } from "@/lib/store";
import { WhenSchema, type When, type WhenMode, type Month } from "@/lib/schema";
import { stepBySlug } from "@/lib/steps";
import { useStepNav } from "./nav";
import { cn } from "@/lib/cn";

const meta = stepBySlug("when")!;
const MONTH_LABELS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];
const YEARS = [2026, 2027, 2028];

export function WhenStep() {
  const saved = useIntake((s) => s.draft.when);
  const setWhen = useIntake((s) => s.setWhen);
  const { backHref, goNext } = useStepNav("when");

  const [mode, setMode] = useState<WhenMode>(saved?.mode ?? "month");
  const [startDate, setStartDate] = useState(saved?.startDate ?? "");
  const [endDate, setEndDate] = useState(saved?.endDate ?? "");
  const [months, setMonths] = useState<number[]>(saved?.months ?? []);
  const [year, setYear] = useState<number | undefined>(saved?.year);

  const candidate: When = {
    mode,
    ...(mode === "exact" ? { startDate, endDate } : {}),
    ...(mode === "month" ? { months: months as Month[], year } : {}),
    ...(mode === "flexible" ? { year } : {}),
  };
  const valid = WhenSchema.safeParse(candidate).success;

  function toggleMonth(m: number) {
    setMonths((prev) =>
      prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m].sort((a, b) => a - b),
    );
  }

  return (
    <StepShell
      stepIndex={meta.index}
      title="When are you thinking of going?"
      helper="This sets which places are in season. Flexible answers keep more destinations on the table — we'll say so as you go."
      back={{ href: backHref }}
      primary={{
        label: meta.cta,
        disabled: !valid,
        onClick: () => {
          if (!valid) return;
          setWhen(candidate);
          goNext();
        },
      }}
    >
      <ChoiceGrid
        ariaLabel="How firm are your dates"
        mode="single"
        value={[mode]}
        onChange={([m]) => setMode(m as WhenMode)}
        options={[
          { id: "exact", title: "Exact dates", description: "I know when I'm traveling", icon: "◆" },
          { id: "month", title: "A target month", description: "Roughly, one or more months", icon: "◑" },
          { id: "flexible", title: "Flexible", description: "Sometime in the next year", icon: "○" },
        ]}
      />

      <div className="mt-6">
        {mode === "exact" && (
          <div className="flex flex-wrap gap-4">
            <label className="flex flex-col gap-1 text-sm text-muted">
              Start
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="tabular rounded-lg border border-hairline bg-surface px-3 py-2 text-ink"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm text-muted">
              End
              <input
                type="date"
                value={endDate}
                min={startDate || undefined}
                onChange={(e) => setEndDate(e.target.value)}
                className="tabular rounded-lg border border-hairline bg-surface px-3 py-2 text-ink"
              />
            </label>
          </div>
        )}

        {mode === "month" && (
          <div>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {MONTH_LABELS.map((label, i) => {
                const m = i + 1;
                const on = months.includes(m);
                return (
                  <button
                    key={m}
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    onClick={() => toggleMonth(m)}
                    className={cn(
                      "tabular rounded-lg border py-2 text-sm transition-colors cursor-pointer",
                      on
                        ? "border-moss bg-moss/8 text-ink"
                        : "border-hairline bg-surface text-muted hover:border-ink/30",
                    )}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            <YearPicker year={year} setYear={setYear} optional />
          </div>
        )}

        {mode === "flexible" && (
          <div>
            <p className="text-sm text-muted">
              Great — staying open means almost everywhere stays viable. Narrow it
              later if you like.
            </p>
            <YearPicker year={year} setYear={setYear} optional />
          </div>
        )}
      </div>
    </StepShell>
  );
}

function YearPicker({
  year,
  setYear,
  optional,
}: {
  year?: number;
  setYear: (y?: number) => void;
  optional?: boolean;
}) {
  return (
    <div className="mt-4 flex items-center gap-2">
      <span className="text-sm text-muted">Year{optional ? " (optional)" : ""}:</span>
      <div className="flex gap-2">
        {YEARS.map((y) => (
          <button
            key={y}
            type="button"
            onClick={() => setYear(year === y ? undefined : y)}
            className={cn(
              "tabular rounded-full border px-3 py-1 text-sm transition-colors cursor-pointer",
              year === y
                ? "border-moss bg-moss/8 text-ink"
                : "border-hairline bg-surface text-muted hover:border-ink/30",
            )}
          >
            {y}
          </button>
        ))}
      </div>
    </div>
  );
}
