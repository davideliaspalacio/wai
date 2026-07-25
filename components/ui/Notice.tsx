"use client";

import { cn } from "@/lib/cn";

type Action = { label: string; onClick: () => void };

type Props = {
  tone?: "warning" | "info";
  children: React.ReactNode;
  actions?: Action[];
};

/**
 * Inline notice. Warnings use clay and only ever appear for a real constraint
 * (spec §7). They state the fact and the options, and never apologize.
 */
export function Notice({ tone = "info", children, actions }: Props) {
  const warning = tone === "warning";
  return (
    <div
      role={warning ? "alert" : "status"}
      className={cn(
        "rounded-xl border px-4 py-3 text-sm",
        warning
          ? "border-clay/40 bg-clay/6 text-ink"
          : "border-hairline bg-surface text-ink",
      )}
    >
      <div className="flex gap-2.5">
        <span
          aria-hidden
          className={cn("mt-0.5 shrink-0 text-base leading-none", warning ? "text-clay" : "text-moss")}
        >
          {warning ? "▲" : "◍"}
        </span>
        <div className="min-w-0 flex-1">
          <div className={warning ? "text-ink" : "text-muted"}>{children}</div>
          {actions && actions.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
              {actions.map((a) => (
                <button
                  key={a.label}
                  type="button"
                  onClick={a.onClick}
                  className="text-sm font-medium text-moss underline-offset-4 hover:underline cursor-pointer"
                >
                  {a.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
