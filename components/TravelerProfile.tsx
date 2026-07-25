import type { TravelerReview } from "@/lib/ai/review";

/**
 * Traveler-facing view of the AI read (shown at the end of the form). Only the
 * warm, appropriate parts — headline, profile, and what they'd love. The
 * internal fit / watch-outs / pitch angle stay in the admin.
 */
export function TravelerProfile({ review }: { review: TravelerReview }) {
  return (
    <section className="mt-10 rounded-2xl border border-hairline bg-surface p-6">
      <p className="tabular text-xs uppercase tracking-[0.2em] text-moss">
        How we read your trip
      </p>
      <h2 className="mt-3 font-serif text-[1.75rem] leading-tight text-ink">
        {review.headline}
      </h2>
      <p className="mt-3 text-[15px] leading-relaxed text-muted">{review.profile}</p>

      {review.loves.length > 0 && (
        <div className="mt-5">
          <p className="text-sm font-medium text-ink">What we think you&apos;ll love</p>
          <ul className="mt-2 space-y-2">
            {review.loves.map((l, i) => (
              <li key={i} className="flex gap-2 text-[15px] text-ink">
                <span aria-hidden className="text-moss">
                  —
                </span>
                <span>{l}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
