import Link from "next/link";
import { notFound } from "next/navigation";
import { getLead } from "@/lib/leads";
import { researchTravel } from "@/lib/travel";
import { getOrCreatePrepNotes } from "@/app/actions/planning";
import { TripSummary } from "@/components/TripSummary";
import { ProgressBar } from "@/components/trip/ProgressBar";
import { ChecklistSection } from "@/components/trip/ChecklistSection";
import { FlightOptions, HotelOptions, CarOptions } from "@/components/trip/BookingOptionsList";
import { VisaNote, HealthNote, InsuranceNote } from "@/components/trip/PrepNote";
import { TripChat } from "@/components/trip/TripChat";

export const dynamic = "force-dynamic";

export default async function TripPlanningPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const lead = await getLead(id);
  if (!lead) notFound();

  const [research, prepNotes] = await Promise.all([
    researchTravel(lead.brief),
    getOrCreatePrepNotes(id),
  ]);

  const profileHref = lead.qualified ? `/booking?id=${id}` : `/thanks?id=${id}`;

  return (
    <main className="mx-auto w-full max-w-[640px] px-5 py-10 pb-28">
      <Link href={profileHref} className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">
        ‹ Your trip profile
      </Link>

      <p className="mt-5 tabular text-xs uppercase tracking-[0.2em] text-moss">Planning your trip</p>
      <h1 className="mt-3 font-serif text-[2.5rem] leading-[1.05] text-ink">
        Let&apos;s get everything booked.
      </h1>
      <p className="mt-3 max-w-prose text-[15px] text-muted">
        Real options where we have them, and a running list of what&apos;s left. Come back
        anytime — this page remembers where you left off.
      </p>

      <div className="mt-8">
        <TripSummary brief={lead.brief} />
      </div>

      <div className="mt-6">
        <ProgressBar planning={lead.planning} />
      </div>

      <div className="mt-6 grid gap-3">
        <ChecklistSection leadId={id} itemKey="flights" initialStatus={lead.planning.flights}>
          <FlightOptions flights={research.flights} />
        </ChecklistSection>

        <ChecklistSection leadId={id} itemKey="hotels" initialStatus={lead.planning.hotels}>
          <HotelOptions hotels={research.hotels} />
        </ChecklistSection>

        <ChecklistSection leadId={id} itemKey="car" initialStatus={lead.planning.car}>
          <CarOptions cars={research.cars} />
        </ChecklistSection>

        <ChecklistSection leadId={id} itemKey="visa" initialStatus={lead.planning.visa}>
          <VisaNote notes={prepNotes} />
        </ChecklistSection>

        <ChecklistSection leadId={id} itemKey="vaccines" initialStatus={lead.planning.vaccines}>
          <HealthNote notes={prepNotes} />
        </ChecklistSection>

        <ChecklistSection leadId={id} itemKey="insurance" initialStatus={lead.planning.insurance}>
          <InsuranceNote notes={prepNotes} />
        </ChecklistSection>
      </div>

      <TripChat leadId={id} />
    </main>
  );
}
