import { CHECKLIST_KEYS, planningProgress, type PlanningChecklist } from "@/lib/planning";

export function ProgressBar({ planning }: { planning: PlanningChecklist }) {
  const { done, total, percent, remaining } = planningProgress(planning);

  return (
    <div className="rounded-2xl border border-hairline bg-surface p-5">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-medium text-ink">Trip planning progress</span>
        <span className="tabular text-sm text-muted">
          {done} / {total} handled
        </span>
      </div>

      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-hairline">
        <div
          className="h-full rounded-full bg-moss transition-all duration-500 ease-out"
          style={{ width: `${percent}%` }}
        />
      </div>

      {remaining.length > 0 ? (
        <p className="mt-3 text-sm text-muted">
          Still open: {remaining.map((k) => LABEL[k]).join(", ")}.
        </p>
      ) : (
        <p className="mt-3 text-sm text-moss">Everything on the list is handled.</p>
      )}
    </div>
  );
}

const LABEL: Record<(typeof CHECKLIST_KEYS)[number], string> = {
  flights: "flights",
  hotels: "hotels",
  car: "car rental",
  visa: "visa",
  vaccines: "vaccines & health",
  insurance: "insurance",
};
