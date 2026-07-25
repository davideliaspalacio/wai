"use client";

import { useState, useTransition } from "react";
import { markChecklistItem } from "@/app/actions/planning";
import { CHECKLIST_META, type ChecklistKey, type ChecklistStatus } from "@/lib/planning";
import { cn } from "@/lib/cn";

type Props = {
  leadId: string;
  itemKey: ChecklistKey;
  initialStatus: ChecklistStatus;
  children: React.ReactNode;
};

/**
 * One collapsible checklist row. Holds optimistic local status so the UI
 * responds instantly; `markChecklistItem` persists it server-side. Handled
 * items (booked/done/skipped) collapse but stay reachable to undo.
 */
export function ChecklistSection({ leadId, itemKey, initialStatus, children }: Props) {
  const meta = CHECKLIST_META[itemKey];
  const [status, setStatus] = useState<ChecklistStatus>(initialStatus);
  const [open, setOpen] = useState(initialStatus === "todo");
  const [pending, startTransition] = useTransition();

  function set(next: ChecklistStatus) {
    setStatus(next);
    if (next === "todo") setOpen(true);
    startTransition(() => {
      markChecklistItem(leadId, itemKey, next);
    });
  }

  const handled = status !== "todo";

  return (
    <div className="rounded-2xl border border-hairline bg-surface">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left"
        aria-expanded={open}
      >
        <span className="flex items-center gap-3">
          <span
            aria-hidden
            className={cn("text-lg leading-none", handled ? "text-moss" : "text-muted")}
          >
            {meta.icon}
          </span>
          <span className="font-medium text-ink">{meta.label}</span>
        </span>
        <span className="flex items-center gap-3">
          <StatusBadge status={status} doneLabel={meta.doneLabel} />
          <span aria-hidden className={cn("text-muted transition-transform", open && "rotate-90")}>
            ›
          </span>
        </span>
      </button>

      {open && (
        <div className="border-t border-hairline px-5 py-4">
          {children}

          <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-hairline pt-4">
            {!handled ? (
              <>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => set(meta.kind === "book" ? "booked" : "done")}
                  className="rounded-full bg-moss px-4 py-2 text-sm font-medium text-paper transition-colors hover:bg-moss/90 disabled:opacity-60"
                >
                  Mark as {meta.doneLabel.toLowerCase()}
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => set("skipped")}
                  className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline"
                >
                  Not needed for me
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={pending}
                onClick={() => set("todo")}
                className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline"
              >
                Undo
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status, doneLabel }: { status: ChecklistStatus; doneLabel: string }) {
  if (status === "todo") {
    return <span className="tabular rounded-full bg-ink/6 px-2 py-0.5 text-[11px] text-muted">To do</span>;
  }
  if (status === "skipped") {
    return <span className="tabular rounded-full bg-ink/6 px-2 py-0.5 text-[11px] text-muted">Skipped</span>;
  }
  return (
    <span className="tabular rounded-full bg-moss/12 px-2 py-0.5 text-[11px] font-medium text-moss">
      {doneLabel}
    </span>
  );
}
