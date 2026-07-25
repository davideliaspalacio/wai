"use client";

import { useRouter } from "next/navigation";
import { nextStep, prevStep, type StepSlug } from "@/lib/steps";

/** Shared step navigation: quiet Back on the left, forward on primary. */
export function useStepNav(slug: StepSlug) {
  const router = useRouter();
  const prev = prevStep(slug);
  const next = nextStep(slug);
  return {
    backHref: prev ? `/plan/${prev.slug}` : "/",
    goNext: () => {
      if (next) router.push(`/plan/${next.slug}`);
    },
    nextSlug: next?.slug,
  };
}
