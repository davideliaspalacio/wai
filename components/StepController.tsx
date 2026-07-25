"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useIntake, canAccess, firstIncompleteSlug } from "@/lib/store";
import { type StepSlug } from "@/lib/steps";
import { WhenStep } from "@/components/steps/WhenStep";
import { DurationStep } from "@/components/steps/DurationStep";
import { DestinationsStep } from "@/components/steps/DestinationsStep";
import { BudgetStep } from "@/components/steps/BudgetStep";
import { PaceStep } from "@/components/steps/PaceStep";
import { AccommodationStep } from "@/components/steps/AccommodationStep";
import { ActivitiesStep } from "@/components/steps/ActivitiesStep";

/**
 * Reads the persisted draft, waits for hydration, and guards access: you can
 * only view a step once every earlier step is complete. Otherwise redirect to
 * the earliest incomplete step (spec §8.1, §9 refresh criterion).
 */
export function StepController({ slug }: { slug: string }) {
  const draft = useIntake((s) => s.draft);
  const hydrated = useIntake((s) => s.hydrated);
  const router = useRouter();

  useEffect(() => {
    if (!hydrated) return;
    if (!canAccess(draft, slug as StepSlug)) {
      router.replace(`/plan/${firstIncompleteSlug(draft)}`);
    }
  }, [hydrated, draft, slug, router]);

  if (!hydrated) return <ShellSkeleton />;
  if (!canAccess(draft, slug as StepSlug)) return null; // redirecting

  switch (slug as StepSlug) {
    case "when":
      return <WhenStep />;
    case "duration":
      return <DurationStep />;
    case "destinations":
      return <DestinationsStep />;
    case "budget":
      return <BudgetStep />;
    case "pace":
      return <PaceStep />;
    case "accommodation":
      return <AccommodationStep />;
    case "activities":
      return <ActivitiesStep />;
  }
}

function ShellSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[640px] px-5 pt-10">
      <div className="h-3 w-16 rounded bg-hairline" />
      <div className="mt-6 h-10 w-3/4 rounded bg-hairline" />
      <div className="mt-8 space-y-3">
        <div className="h-16 rounded-xl bg-hairline/60" />
        <div className="h-16 rounded-xl bg-hairline/60" />
        <div className="h-16 rounded-xl bg-hairline/60" />
      </div>
    </div>
  );
}
