"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";

type Props = {
  value: string[];
  onChange: (v: string[]) => void;
  max: number;
  placeholder: string;
  ariaLabel: string;
};

/** Free-text chips, capped at `max`. Enter (or comma) commits an entry. */
export function TagInput({ value, onChange, max, placeholder, ariaLabel }: Props) {
  const [draft, setDraft] = useState("");
  const full = value.length >= max;

  function commit() {
    const t = draft.trim();
    if (!t || full) return;
    if (!value.includes(t)) onChange([...value, t]);
    setDraft("");
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-hairline bg-surface p-2">
        {value.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1.5 rounded-full bg-moss/10 px-3 py-1 text-sm text-ink"
          >
            {tag}
            <button
              type="button"
              onClick={() => onChange(value.filter((v) => v !== tag))}
              aria-label={`Remove ${tag}`}
              className="text-muted hover:text-clay cursor-pointer"
            >
              ×
            </button>
          </span>
        ))}
        {!full && (
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === ",") {
                e.preventDefault();
                commit();
              } else if (e.key === "Backspace" && !draft && value.length) {
                onChange(value.slice(0, -1));
              }
            }}
            onBlur={commit}
            placeholder={value.length === 0 ? placeholder : "Add another…"}
            aria-label={ariaLabel}
            className={cn(
              "min-w-[12ch] flex-1 bg-transparent px-2 py-1 text-[15px] text-ink outline-none",
              "placeholder:text-muted/60",
            )}
          />
        )}
      </div>
      <div className="tabular mt-1 text-xs text-muted">
        {value.length} / {max}
      </div>
    </div>
  );
}
