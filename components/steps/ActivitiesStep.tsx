"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { StepShell } from "@/components/ui/StepShell";
import { ChoiceGrid, type Option } from "@/components/ui/ChoiceGrid";
import { TagInput } from "@/components/ui/TagInput";
import { Notice } from "@/components/ui/Notice";
import { useIntake } from "@/lib/store";
import { IntakeSchema, type ActivityCategory, type Intake } from "@/lib/schema";
import { stepBySlug } from "@/lib/steps";
import { useStepNav } from "./nav";
import { ACTIVITY_CATEGORIES } from "@/lib/data/activities";
import { getDestination } from "@/lib/data/destinations";
import { submitBrief } from "@/app/actions/submit";

const meta = stepBySlug("activities")!;

export function ActivitiesStep() {
  const draft = useIntake((s) => s.draft);
  const setActivities = useIntake((s) => s.setActivities);
  const { backHref } = useStepNav("activities");
  const router = useRouter();

  const saved = draft.activities;
  const [categories, setCategories] = useState<ActivityCategory[]>(saved?.categories ?? []);
  const [mustDo, setMustDo] = useState<string[]>(saved?.mustDo ?? []);
  const [avoid, setAvoid] = useState<string[]>(saved?.avoid ?? []);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selected = draft.destinations?.selected ?? [];

  // Only categories present in at least one selected destination (spec §5 step 7).
  const available = useMemo(() => {
    if (selected.length === 0) return ACTIVITY_CATEGORIES;
    const tagset = new Set<ActivityCategory>();
    for (const slug of selected) {
      getDestination(slug)?.tags.forEach((t) => tagset.add(t));
    }
    return ACTIVITY_CATEGORIES.filter((c) => tagset.has(c.key));
  }, [selected]);

  const options: Option[] = available.map((c) => ({
    id: c.key,
    title: c.label,
    description: c.blurb,
    icon: c.icon,
  }));

  const ready = !!(
    draft.when &&
    draft.duration &&
    draft.destinations &&
    draft.budget &&
    draft.pace &&
    draft.accommodation
  );

  if (!ready) return null; // guard will redirect

  async function onSubmit() {
    setError(null);
    // No contact here — it's captured after the profile is shown (value-first).
    const intake: Intake = {
      when: draft.when!,
      duration: draft.duration!,
      destinations: draft.destinations!,
      budget: draft.budget!,
      pace: draft.pace!,
      accommodation: draft.accommodation!,
      activities: { categories, mustDo, avoid },
    };

    const parsed = IntakeSchema.safeParse(intake);
    if (!parsed.success) {
      setError("Something in the form needs another look. Please review your answers.");
      return;
    }

    setActivities(intake.activities); // persist so a refresh keeps it

    setSubmitting(true);
    try {
      const result = await submitBrief(parsed.data);
      if (!result.ok) {
        setSubmitting(false);
        setError("We couldn't build that just now. Please try again.");
        return;
      }
      // Show the results immediately in-app (no "we'll email it" gate).
      const dest = result.qualified ? "/booking" : "/thanks";
      router.push(`${dest}?id=${result.id}`);
    } catch {
      setSubmitting(false);
      setError("We couldn't build that just now. Please try again.");
    }
  }

  return (
    <StepShell
      stepIndex={meta.index}
      title="What do you want out of it?"
      helper="Pick what you're drawn to, then tell us the one thing you must do — those free-text notes are the most useful part of this whole form. We'll build your profile on the spot."
      back={{ href: backHref }}
      primary={{
        label: submitting ? "Building your profile…" : meta.cta,
        disabled: submitting,
        loading: submitting,
        onClick: onSubmit,
      }}
      notice={error ? <Notice tone="warning">{error}</Notice> : undefined}
    >
      {options.length > 0 && (
        <ChoiceGrid
          ariaLabel="Activity categories"
          mode="multi"
          columns={2}
          value={categories}
          onChange={(ids) => setCategories(ids as ActivityCategory[])}
          options={options}
        />
      )}

      <div className="mt-10 space-y-6">
        <div>
          <label className="mb-2 block text-[15px] text-ink">One thing you must do</label>
          <TagInput
            value={mustDo}
            onChange={setMustDo}
            max={3}
            placeholder="Stand at the rim of Iguazú at sunrise"
            ariaLabel="Something you must do"
          />
        </div>
        <div>
          <label className="mb-2 block text-[15px] text-ink">Anything to avoid</label>
          <TagInput
            value={avoid}
            onChange={setAvoid}
            max={3}
            placeholder="Long overnight bus rides"
            ariaLabel="Something to avoid"
          />
        </div>
      </div>
    </StepShell>
  );
}
