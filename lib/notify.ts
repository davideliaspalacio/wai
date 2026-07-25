import { Resend } from "resend";
import type { TripBrief } from "./schema";
import type { TravelerReview } from "./ai/review";
import { destinationName } from "./data/destinations";

/** Fire the ops notification on submit. No-ops without Resend creds. */
export async function notifyBrief(
  brief: TripBrief,
  review: TravelerReview | null = null,
): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.LEAD_NOTIFY_EMAIL;

  if (!apiKey || !to) {
    console.log(`[notify] Resend not configured — no email for ${brief.id}`);
    return;
  }
  if (!brief.contact?.email) {
    console.log(`[notify] no contact yet — skipping email for ${brief.id}`);
    return;
  }

  const resend = new Resend(apiKey);
  const from = process.env.LEAD_FROM_EMAIL ?? "Trip Intake <onboarding@resend.dev>";
  const flag = brief.qualification.qualified ? "★ Qualified" : "New";

  await resend.emails.send({
    from,
    to,
    replyTo: brief.contact!.email, // guarded above
    subject: `${flag} trip lead — ${brief.contact!.name}`,
    text: summarize(brief, review),
  });
}

function summarize(b: TripBrief, review: TravelerReview | null): string {
  const dests = b.destinations.openToSuggestions
    ? "Open to suggestions"
    : b.destinations.selected.map(destinationName).join(", ");
  const when =
    b.when.mode === "exact"
      ? `${b.when.startDate} → ${b.when.endDate}`
      : b.when.mode === "month"
        ? `Months ${b.when.months?.join(", ")}${b.when.year ? ` ${b.when.year}` : ""}`
        : `Flexible${b.when.year ? ` (${b.when.year})` : ""}`;

  return [
    `${b.contact?.name ?? "—"} <${b.contact?.email ?? "—"}>${b.contact?.phone ? ` · ${b.contact.phone}` : ""}`,
    ``,
    `Qualified: ${b.qualification.qualified ? "YES" : "no"} (score ${b.qualification.score})`,
    `Signals: ${b.qualification.reasons.join("; ") || "none"}`,
    ``,
    `When: ${when}`,
    `Length: ${b.duration.nights} nights (${b.duration.flexibility})`,
    `Destinations: ${dests}`,
    `Budget: ${b.budget.currency} ${b.budget.perPerson.toLocaleString()}/person, ${b.budget.travelers} pax, ` +
      `flights ${b.budget.includesFlights ? "included" : "separate"} → ${b.budget.tier} tier`,
    `Pace: ${b.pace}`,
    `Stays: ${b.accommodation.types.join(", ")} (priority: ${b.accommodation.priority})`,
    `Activities: ${b.activities.categories.join(", ") || "—"}`,
    `Must do: ${b.activities.mustDo.join("; ") || "—"}`,
    `Avoid: ${b.activities.avoid.join("; ") || "—"}`,
    ...(review
      ? [
          ``,
          `— AI read —`,
          `${review.headline} [fit: ${review.fit}]`,
          review.profile,
          `Loves: ${review.loves.join("; ")}`,
          `Watch-outs: ${review.watchouts.join("; ")}`,
          `Angle: ${review.pitchAngle}`,
        ]
      : []),
    ``,
    `Brief ID: ${b.id}`,
  ].join("\n");
}
