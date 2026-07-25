import Link from "next/link";
import { ClearDraft } from "@/components/ClearDraft";
import { TripSummary } from "@/components/TripSummary";
import { TravelerProfile } from "@/components/TravelerProfile";
import { LeadContactForm } from "@/components/LeadContactForm";
import { getLead } from "@/lib/leads";

export const dynamic = "force-dynamic";

// Qualified route (spec §6): value-first — show the profile immediately, then
// invite them to have a planner take it further.
export default async function BookingPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const { id } = await searchParams;
  const lead = id ? await getLead(id) : null;
  const bookingUrl = process.env.NEXT_PUBLIC_BOOKING_URL || undefined;

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[640px] flex-col justify-center px-5 py-16">
      <ClearDraft />
      <p className="tabular text-xs uppercase tracking-[0.2em] text-moss">
        Your travel profile
      </p>

      <h1 className="mt-5 font-serif text-[2.75rem] leading-[1.05] text-ink sm:text-[3.25rem]">
        Here&apos;s how your trip is shaping up.
      </h1>

      <p className="mt-5 max-w-prose text-[17px] leading-relaxed text-muted">
        Built from your answers just now. Take a look — and if it feels right,
        have one of our planners take it the rest of the way.
      </p>

      {lead ? (
        <>
          <TripSummary brief={lead.brief} />
          {lead.review && <TravelerProfile review={lead.review} />}
          <LeadContactForm leadId={lead.id} qualified={lead.qualified} bookingUrl={bookingUrl} />
        </>
      ) : (
        <p className="mt-8 text-muted">
          We couldn&apos;t find that profile.{" "}
          <Link href="/plan/when" className="text-moss underline-offset-4 hover:underline">
            Start again
          </Link>
          .
        </p>
      )}

      <div className="mt-10">
        <Link
          href="/"
          className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline"
        >
          Back to the start
        </Link>
      </div>
    </main>
  );
}
