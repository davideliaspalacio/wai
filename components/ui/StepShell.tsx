"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { TOTAL_STEPS } from "@/lib/steps";
import { cn } from "@/lib/cn";

type Primary = {
  label: string;
  onClick?: () => void;
  href?: string;
  disabled?: boolean;
  loading?: boolean;
};

type Props = {
  stepIndex: number; // 1-based
  title: string;
  helper?: string;
  children: React.ReactNode;
  notice?: React.ReactNode;
  back?: { href: string } | null;
  primary: Primary;
  secondary?: { label: string; onClick: () => void };
};

export function StepShell({
  stepIndex,
  title,
  helper,
  children,
  notice,
  back,
  primary,
  secondary,
}: Props) {
  const reduce = useReducedMotion();

  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-1 flex-col px-5 pb-8 pt-4 sm:pt-10">
      <motion.div
        // Cross-fade + 12px shift on the axis of travel (spec §7 motion).
        initial={reduce ? { opacity: 0 } : { opacity: 0, x: 12 }}
        animate={reduce ? { opacity: 1 } : { opacity: 1, x: 0 }}
        transition={{ duration: 0.24, ease: "easeOut" }}
        className="flex flex-1 flex-col"
      >
        <div className="tabular text-xs tracking-wide text-muted">
          {String(stepIndex).padStart(2, "0")} / {String(TOTAL_STEPS).padStart(2, "0")}
        </div>

        <h1
          aria-live="polite"
          className="mt-3 font-serif text-[2.5rem] leading-[1.05] text-ink sm:text-[3rem]"
        >
          {title}
        </h1>

        {helper && (
          <p className="mt-3 max-w-prose text-[15px] text-muted">{helper}</p>
        )}

        {/* the control */}
        <div className="mt-8 flex-1">{children}</div>

        {notice && <div className="mt-6">{notice}</div>}

        {/* footer: Back quiet on the left, primary names the outcome on the right */}
        <div className="mt-10 flex items-center justify-between gap-4">
          {back ? (
            <Link
              href={back.href}
              className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline"
            >
              Back
            </Link>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-4">
            {secondary && (
              <button
                type="button"
                onClick={secondary.onClick}
                className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline cursor-pointer"
              >
                {secondary.label}
              </button>
            )}
            <PrimaryButton {...primary} />
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function PrimaryButton({ label, onClick, href, disabled, loading }: Primary) {
  const classes = cn(
    "inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-medium transition-colors",
    disabled || loading
      ? "bg-moss/40 text-paper/80 cursor-not-allowed"
      : "bg-moss text-paper hover:bg-moss/90 cursor-pointer",
  );

  if (href && !disabled) {
    return (
      <Link href={href} className={classes}>
        {label}
      </Link>
    );
  }

  return (
    <button type="button" onClick={onClick} disabled={disabled || loading} className={classes}>
      {loading && (
        <span
          aria-hidden
          className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-paper/40 border-t-paper"
        />
      )}
      {label}
    </button>
  );
}
