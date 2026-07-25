"use client";

import { useEffect, useRef, useState } from "react";
import { OptionCard } from "./OptionCard";
import { cn } from "@/lib/cn";

export type Option = {
  id: string;
  title: string;
  description?: string;
  icon?: string;
  meta?: string;
  badge?: string;
  disabled?: boolean;
  reason?: string;
};

type Props = {
  options: Option[];
  value: string[]; // selected ids (length 0–1 for single)
  onChange: (ids: string[]) => void;
  mode?: "single" | "multi";
  columns?: 1 | 2;
  ariaLabel: string;
};

/**
 * Keyboard-navigable option grid (spec §7 quality floor): roving tabindex,
 * arrow keys move focus, Enter/Space toggles. Disabled options are skipped
 * in focus order but stay visible with their reason.
 */
export function ChoiceGrid({
  options,
  value,
  onChange,
  mode = "single",
  columns = 1,
  ariaLabel,
}: Props) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const enabledIdx = options
    .map((o, i) => (o.disabled ? -1 : i))
    .filter((i) => i >= 0);
  const [focused, setFocused] = useState<number>(enabledIdx[0] ?? 0);

  useEffect(() => {
    if (!enabledIdx.includes(focused)) setFocused(enabledIdx[0] ?? 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options.length]);

  function toggle(id: string) {
    if (mode === "single") {
      onChange([id]);
    } else {
      onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);
    }
  }

  function moveFocus(dir: 1 | -1) {
    const pos = enabledIdx.indexOf(focused);
    const next = enabledIdx[(pos + dir + enabledIdx.length) % enabledIdx.length];
    setFocused(next);
    refs.current[next]?.focus();
  }

  function onKeyDown(e: React.KeyboardEvent, index: number) {
    switch (e.key) {
      case "ArrowDown":
      case "ArrowRight":
        e.preventDefault();
        moveFocus(1);
        break;
      case "ArrowUp":
      case "ArrowLeft":
        e.preventDefault();
        moveFocus(-1);
        break;
      case "Home":
        e.preventDefault();
        setFocused(enabledIdx[0]);
        refs.current[enabledIdx[0]]?.focus();
        break;
      case "End":
        e.preventDefault();
        setFocused(enabledIdx[enabledIdx.length - 1]);
        refs.current[enabledIdx[enabledIdx.length - 1]]?.focus();
        break;
      case " ":
      case "Enter":
        e.preventDefault();
        if (!options[index].disabled) toggle(options[index].id);
        break;
    }
  }

  return (
    <div
      role={mode === "single" ? "radiogroup" : "group"}
      aria-label={ariaLabel}
      className={cn(
        "grid gap-3",
        columns === 2 ? "sm:grid-cols-2" : "grid-cols-1",
      )}
    >
      {options.map((o, i) => (
        <OptionCard
          key={o.id}
          ref={(el) => {
            refs.current[i] = el;
          }}
          mode={mode}
          title={o.title}
          description={o.description}
          icon={o.icon}
          meta={o.meta}
          badge={o.badge}
          reason={o.reason}
          disabled={o.disabled}
          selected={value.includes(o.id)}
          tabIndex={o.disabled ? -1 : i === focused ? 0 : -1}
          onSelect={() => toggle(o.id)}
          onKeyDown={(e) => onKeyDown(e, i)}
        />
      ))}
    </div>
  );
}
