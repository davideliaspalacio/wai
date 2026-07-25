"use client";

import { useEffect } from "react";
import { useIntake } from "@/lib/store";

/**
 * Clears the persisted intake draft once, on mount. Rendered on the terminal
 * pages (booking / thanks) so a completed submission starts fresh next time —
 * done here rather than in the submit handler to avoid tripping the step guard
 * mid-navigation.
 */
export function ClearDraft() {
  const reset = useIntake((s) => s.reset);
  useEffect(() => {
    reset();
  }, [reset]);
  return null;
}
