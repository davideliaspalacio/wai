"use client";

import { forwardRef } from "react";
import { cn } from "@/lib/cn";

export type OptionCardProps = {
  title: string;
  description?: string;
  icon?: string;
  meta?: string; // right-aligned mono (nights, transfer time, price…)
  badge?: string; // e.g. "pairs well"
  selected?: boolean;
  disabled?: boolean;
  reason?: string; // shown when disabled — absence without explanation reads as a bug
  mode?: "single" | "multi";
  onSelect?: () => void;
  tabIndex?: number;
  onKeyDown?: (e: React.KeyboardEvent) => void;
};

/**
 * A selectable card. role/aria mirror the grid mode: radio for single-select,
 * checkbox for multi-select. Disabled options stay visible with their reason.
 */
export const OptionCard = forwardRef<HTMLButtonElement, OptionCardProps>(
  function OptionCard(
    {
      title,
      description,
      icon,
      meta,
      badge,
      selected = false,
      disabled = false,
      reason,
      mode = "single",
      onSelect,
      tabIndex,
      onKeyDown,
    },
    ref,
  ) {
    return (
      <button
        ref={ref}
        type="button"
        role={mode === "single" ? "radio" : "checkbox"}
        aria-checked={selected}
        aria-disabled={disabled || undefined}
        disabled={disabled}
        tabIndex={tabIndex}
        onClick={disabled ? undefined : onSelect}
        onKeyDown={onKeyDown}
        className={cn(
          "group relative w-full text-left rounded-xl border p-4 transition-colors duration-150",
          "flex items-start gap-3",
          "focus-visible:outline-2 focus-visible:outline-moss focus-visible:outline-offset-2",
          disabled
            ? "cursor-not-allowed border-hairline bg-transparent opacity-60"
            : selected
              ? "border-moss bg-moss/8 cursor-pointer"
              : "border-hairline bg-surface hover:border-ink/30 cursor-pointer",
        )}
      >
        {icon && (
          <span
            aria-hidden
            className={cn(
              "mt-0.5 shrink-0 text-lg leading-none",
              selected ? "text-moss" : "text-muted",
            )}
          >
            {icon}
          </span>
        )}

        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="font-medium text-ink">{title}</span>
            {badge && (
              <span className="tabular rounded-full bg-moss/10 px-2 py-0.5 text-[11px] font-medium text-moss">
                {badge}
              </span>
            )}
          </span>
          {description && (
            <span className="mt-0.5 block text-sm text-muted">{description}</span>
          )}
          {disabled && reason && (
            <span className="mt-1 block text-sm text-clay">{reason}</span>
          )}
        </span>

        {meta && (
          <span className="tabular shrink-0 pl-2 text-sm text-muted">{meta}</span>
        )}

        {/* selection tick */}
        <span
          aria-hidden
          className={cn(
            "absolute right-3 top-3 h-4 w-4 rounded-full border transition-colors",
            selected ? "border-moss bg-moss" : "border-transparent",
            meta ? "hidden" : "",
          )}
        >
          {selected && (
            <svg viewBox="0 0 16 16" className="h-full w-full text-paper">
              <path
                d="M4 8.5l2.5 2.5L12 5.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </span>
      </button>
    );
  },
);
