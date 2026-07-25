"use client";

import { cn } from "@/lib/cn";

type Props = {
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  label: string; // accessible label, e.g. "Number of travelers"
  suffix?: string; // e.g. "travelers"
};

/** Numeric stepper — value is mono, per the "planning instrument" direction. */
export function Stepper({ value, onChange, min, max, step = 1, label, suffix }: Props) {
  const clamp = (v: number) => Math.min(max, Math.max(min, v));
  const dec = () => onChange(clamp(value - step));
  const inc = () => onChange(clamp(value + step));

  return (
    <div className="inline-flex items-center gap-4" role="group" aria-label={label}>
      <button
        type="button"
        onClick={dec}
        disabled={value <= min}
        aria-label={`Decrease ${label}`}
        className={cn(
          "h-11 w-11 rounded-full border border-hairline text-xl leading-none",
          "flex items-center justify-center transition-colors",
          value <= min ? "opacity-40" : "hover:border-ink/40 cursor-pointer",
        )}
      >
        −
      </button>

      <div className="min-w-[5ch] text-center">
        <span className="tabular text-3xl text-ink" aria-live="polite">
          {value}
        </span>
        {suffix && <span className="ml-2 text-sm text-muted">{suffix}</span>}
      </div>

      <button
        type="button"
        onClick={inc}
        disabled={value >= max}
        aria-label={`Increase ${label}`}
        className={cn(
          "h-11 w-11 rounded-full border border-hairline text-xl leading-none",
          "flex items-center justify-center transition-colors",
          value >= max ? "opacity-40" : "hover:border-ink/40 cursor-pointer",
        )}
      >
        +
      </button>
    </div>
  );
}
