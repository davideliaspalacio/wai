"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { StepShell } from "@/components/ui/StepShell";
import { Stepper } from "@/components/ui/Stepper";
import { Notice } from "@/components/ui/Notice";
import { useIntake } from "@/lib/store";
import { BudgetInputSchema, type BudgetInput, type Currency } from "@/lib/schema";
import { stepBySlug } from "@/lib/steps";
import { useStepNav } from "./nav";
import { budgetFeedback, CURRENCY_SYMBOL } from "@/lib/logic/budget";
import { ORIGIN_CITIES } from "@/lib/data/origins";
import { cn } from "@/lib/cn";

const meta = stepBySlug("budget")!;
const CURRENCIES: Currency[] = ["USD", "EUR", "GBP"];

export function BudgetStep() {
  const saved = useIntake((s) => s.draft.budget);
  const destinations = useIntake((s) => s.draft.destinations);
  const duration = useIntake((s) => s.draft.duration);
  const setBudget = useIntake((s) => s.setBudget);
  const { backHref, goNext } = useStepNav("budget");
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  const [perPerson, setPerPerson] = useState<number | "">(saved?.perPerson ?? "");
  const [currency, setCurrency] = useState<Currency>(saved?.currency ?? "USD");
  const [travelers, setTravelers] = useState(saved?.travelers ?? 2);
  const [includesFlights, setIncludesFlights] = useState(saved?.includesFlights ?? false);
  const [origin, setOrigin] = useState<string | undefined>(saved?.origin);

  const nights = duration?.nights ?? 7;
  const selected = destinations?.selected ?? [];

  const candidate: BudgetInput = {
    perPerson: typeof perPerson === "number" ? perPerson : 0,
    currency,
    travelers,
    includesFlights,
    origin,
  };
  const valid = BudgetInputSchema.safeParse(candidate).success;
  const feedback = valid ? budgetFeedback(candidate, selected, nights) : null;

  return (
    <StepShell
      stepIndex={meta.index}
      title="What's the budget per person?"
      helper="Your total per traveler, not counting international flights — we ask about those separately because they swing the usable figure by thousands."
      back={{ href: backHref }}
      primary={{
        label: meta.cta,
        disabled: !valid,
        onClick: () => {
          if (!valid) return;
          setBudget(candidate);
          goNext();
        },
      }}
      notice={
        feedback?.belowLeanFloor ? (
          <Notice
            tone="warning"
            actions={[
              { label: "Raise the budget", onClick: () => inputRef.current?.focus() },
              { label: "Trim a stop", onClick: () => router.push(backHref) },
            ]}
          >
            That's below what these places realistically run, even lean. Two ways
            forward: raise the budget, or trim a stop to concentrate it.
          </Notice>
        ) : undefined
      }
    >
      {/* currency */}
      <div className="mb-4 flex gap-2">
        {CURRENCIES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCurrency(c)}
            aria-pressed={currency === c}
            className={cn(
              "tabular rounded-full border px-3 py-1 text-sm transition-colors cursor-pointer",
              currency === c
                ? "border-moss bg-moss/8 text-ink"
                : "border-hairline bg-surface text-muted hover:border-ink/30",
            )}
          >
            {c}
          </button>
        ))}
      </div>

      {/* amount */}
      <div className="flex items-center gap-2 border-b border-hairline pb-2">
        <span className="tabular text-3xl text-muted">{CURRENCY_SYMBOL[currency]}</span>
        <input
          ref={inputRef}
          type="number"
          inputMode="numeric"
          min={0}
          placeholder="4,000"
          value={perPerson}
          onChange={(e) =>
            setPerPerson(e.target.value === "" ? "" : Math.max(0, Number(e.target.value)))
          }
          aria-label="Budget per person"
          className="tabular w-full bg-transparent text-3xl text-ink outline-none placeholder:text-muted/50"
        />
        <span className="whitespace-nowrap text-sm text-muted">/ person</span>
      </div>

      {feedback && (
        <p className="mt-3 text-[15px] text-ink">{feedback.message}</p>
      )}

      {/* flights toggle */}
      <fieldset className="mt-8">
        <legend className="text-sm text-muted">Does that include international flights?</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {[
            { on: false, label: "No — flights are separate" },
            { on: true, label: "Yes — flights are included" },
          ].map((opt) => (
            <button
              key={String(opt.on)}
              type="button"
              onClick={() => setIncludesFlights(opt.on)}
              aria-pressed={includesFlights === opt.on}
              className={cn(
                "rounded-full border px-4 py-2 text-sm transition-colors cursor-pointer",
                includesFlights === opt.on
                  ? "border-moss bg-moss/8 text-ink"
                  : "border-hairline bg-surface text-muted hover:border-ink/30",
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </fieldset>

      {/* origin — lets us show real flight prices later, not required to continue */}
      <fieldset className="mt-8">
        <legend className="text-sm text-muted">
          Where are you flying from? <span className="text-muted/70">(optional)</span>
        </legend>
        <p className="mt-1 text-xs text-muted">
          This lets us show real flight prices and booking links later.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {ORIGIN_CITIES.map((o) => (
            <button
              key={o.code}
              type="button"
              onClick={() => setOrigin(origin === o.code ? undefined : o.code)}
              aria-pressed={origin === o.code}
              className={cn(
                "rounded-full border px-3 py-1.5 text-sm transition-colors cursor-pointer",
                origin === o.code
                  ? "border-moss bg-moss/8 text-ink"
                  : "border-hairline bg-surface text-muted hover:border-ink/30",
              )}
            >
              {o.city}
            </button>
          ))}
        </div>
      </fieldset>

      {/* travelers */}
      <div className="mt-8">
        <div className="mb-3 text-sm text-muted">How many travelers?</div>
        <Stepper
          value={travelers}
          onChange={setTravelers}
          min={1}
          max={16}
          label="Number of travelers"
          suffix={travelers === 1 ? "traveler" : "travelers"}
        />
      </div>
    </StepShell>
  );
}
