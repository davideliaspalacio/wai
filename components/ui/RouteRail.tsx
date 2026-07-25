"use client";

import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { STEP_SLUGS, TOTAL_STEPS } from "@/lib/steps";
import { useIntake, stepComplete } from "@/lib/store";
import { cn } from "@/lib/cn";

/**
 * The route rail (spec §7 signature element). A thin horizontal line with
 * seven nodes; the line draws forward to the active node and completed nodes
 * fill moss. 1px, no labels, no percentage — it reads as an itinerary.
 */
export function RouteRail() {
  const pathname = usePathname();
  const draft = useIntake((s) => s.draft);
  const hydrated = useIntake((s) => s.hydrated);
  const reduce = useReducedMotion();

  const slug = pathname.split("/").pop() ?? "";
  const activeIndex = Math.max(0, STEP_SLUGS.indexOf(slug as (typeof STEP_SLUGS)[number]));

  const progress = activeIndex / (TOTAL_STEPS - 1);

  return (
    <div className="mx-auto w-full max-w-[640px] px-5 pt-6">
      <div className="relative h-2.5" aria-hidden>
        {/* base hairline */}
        <div className="absolute left-[5px] right-[5px] top-1/2 h-px -translate-y-1/2 bg-hairline" />
        {/* drawn moss line */}
        <motion.div
          className="absolute left-[5px] top-1/2 h-px -translate-y-1/2 bg-moss"
          style={{ right: "5px" }}
          initial={false}
          animate={{ width: `calc((100% - 10px) * ${progress})` }}
          transition={{ duration: reduce ? 0 : 0.4, ease: "easeInOut" }}
        />
        {/* nodes */}
        <div className="absolute inset-0 flex items-center justify-between">
          {STEP_SLUGS.map((s, i) => {
            const done = hydrated && stepComplete(draft, s);
            const isActive = i === activeIndex;
            return (
              <span
                key={s}
                className={cn(
                  "h-2.5 w-2.5 rounded-full border transition-colors duration-300",
                  done
                    ? "border-moss bg-moss"
                    : isActive
                      ? "border-moss bg-paper"
                      : "border-hairline bg-paper",
                )}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
