import type { TripPrepNotes } from "@/lib/ai/prepNotes";

const DISCLAIMER =
  "General guidance only — not personalized advice. Always confirm current requirements with the destination's official entry-requirements source, and check with a doctor or travel clinic for health recommendations.";

export function VisaNote({ notes }: { notes: TripPrepNotes | null }) {
  if (!notes) return <NoNotes />;
  return (
    <div>
      <ul className="space-y-1.5">
        {notes.destinations.map((d) => (
          <li key={d.name} className="text-sm text-ink">
            <span className="font-medium">{d.name}:</span> {d.visa}
          </li>
        ))}
      </ul>
      <Disclaimer />
    </div>
  );
}

export function HealthNote({ notes }: { notes: TripPrepNotes | null }) {
  if (!notes) return <NoNotes />;
  return (
    <div>
      <ul className="space-y-1.5">
        {notes.destinations.map((d) => (
          <li key={d.name} className="text-sm text-ink">
            <span className="font-medium">{d.name}:</span> {d.health}
          </li>
        ))}
      </ul>
      <Disclaimer />
    </div>
  );
}

export function InsuranceNote({ notes }: { notes: TripPrepNotes | null }) {
  if (!notes) return <NoNotes />;
  return (
    <div>
      <p className="text-sm text-ink">{notes.generalNote}</p>
      <p className="mt-2 text-sm text-muted">
        <span className="font-medium text-ink">Packing tip:</span> {notes.packingTip}
      </p>
      <Disclaimer />
    </div>
  );
}

function Disclaimer() {
  return <p className="mt-3 text-xs text-muted">{DISCLAIMER}</p>;
}

function NoNotes() {
  return (
    <p className="text-sm text-muted">
      We couldn&apos;t generate guidance for this right now — check the destination&apos;s
      official entry-requirements page directly.
    </p>
  );
}
