"use client";

import { useState } from "react";
import { StepShell } from "@/components/ui/StepShell";
import { ChoiceGrid, type Option } from "@/components/ui/ChoiceGrid";
import { useIntake } from "@/lib/store";
import {
  AccommodationSchema,
  type AccommodationType,
  type AccommodationPriority,
} from "@/lib/schema";
import { stepBySlug } from "@/lib/steps";
import { useStepNav } from "./nav";
import { ACCOMMODATION_TYPES } from "@/lib/data/accommodations";
import { affordableAtTier } from "@/lib/data/accommodations";
import { deriveTier, usableBudgetUSD, TIER_META } from "@/lib/logic/budget";
import { getDestination, destinationName } from "@/lib/data/destinations";

const meta = stepBySlug("accommodation")!;

const PRIORITIES: { id: AccommodationPriority; title: string; description: string }[] = [
  { id: "location", title: "Location", description: "Walkable, central, close to the action" },
  { id: "comfort", title: "Comfort", description: "Space, quiet, and a genuinely good bed" },
  { id: "character", title: "Character", description: "Memorable, design-led, a sense of place" },
  { id: "value", title: "Value", description: "The most trip for the money" },
];

export function AccommodationStep() {
  const budget = useIntake((s) => s.draft.budget);
  const destinations = useIntake((s) => s.draft.destinations);
  const duration = useIntake((s) => s.draft.duration);
  const saved = useIntake((s) => s.draft.accommodation);
  const setAccommodation = useIntake((s) => s.setAccommodation);
  const { backHref, goNext } = useStepNav("accommodation");

  const [types, setTypes] = useState<AccommodationType[]>(saved?.types ?? []);
  const [priority, setPriority] = useState<AccommodationPriority | undefined>(saved?.priority);

  if (!budget || !duration) return null; // guard will redirect

  const selected = destinations?.selected ?? [];
  const nights = duration.nights;
  const tier = deriveTier(usableBudgetUSD(budget, selected), nights);
  const tierLabel = TIER_META[tier].label.toLowerCase();

  const options: Option[] = ACCOMMODATION_TYPES.map((a) => {
    const missingIn = selected.filter((slug) => {
      const d = getDestination(slug);
      return d ? !d.accommodationAvailable.includes(a.key) : false;
    });
    const affordable = affordableAtTier(a.key, tier);
    const availabilityOk = selected.length === 0 || missingIn.length === 0;
    const disabled = !affordable || !availabilityOk;
    const reason = !affordable
      ? `Not a fit for a ${tierLabel} budget`
      : !availabilityOk
        ? `Not offered in ${missingIn.map(destinationName).join(", ")}`
        : undefined;
    return {
      id: a.key,
      title: a.label,
      description: a.blurb,
      icon: a.icon,
      disabled,
      reason,
    };
  });

  const candidate = { types, priority: priority as AccommodationPriority };
  const valid = AccommodationSchema.safeParse(candidate).success;

  return (
    <StepShell
      stepIndex={meta.index}
      title="Where would you like to stay?"
      helper={`Filtered to what a ${tierLabel} budget${selected.length ? " reaches across your stops" : " reaches"}. Anything greyed out shows why.`}
      back={{ href: backHref }}
      primary={{
        label: meta.cta,
        disabled: !valid,
        onClick: () => {
          if (!valid) return;
          setAccommodation(candidate);
          goNext();
        },
      }}
    >
      <ChoiceGrid
        ariaLabel="Accommodation types"
        mode="multi"
        columns={2}
        value={types}
        onChange={(ids) => setTypes(ids as AccommodationType[])}
        options={options}
      />

      <fieldset className="mt-10">
        <legend className="mb-3 text-sm text-muted">
          When we have to choose, what matters most?
        </legend>
        <ChoiceGrid
          ariaLabel="What matters most in a stay"
          mode="single"
          columns={2}
          value={priority ? [priority] : []}
          onChange={([id]) => setPriority(id as AccommodationPriority)}
          options={PRIORITIES.map((p) => ({
            id: p.id,
            title: p.title,
            description: p.description,
          }))}
        />
      </fieldset>
    </StepShell>
  );
}
