"use client";

import { useState } from "react";
import Link from "next/link";
import { ContactSchema } from "@/lib/schema";
import { addContact } from "@/app/actions/contact";

type Props = {
  leadId: string;
  qualified: boolean;
  bookingUrl?: string;
};

/**
 * Optional, post-profile contact capture (value-first). The traveler has
 * already seen their profile; this invites them to have a planner take it
 * further — no hard gate.
 */
export function LeadContactForm({ leadId, qualified, bookingUrl }: Props) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const valid = ContactSchema.safeParse({ name, email, phone: phone || undefined }).success;

  async function submit() {
    setError(null);
    if (!valid) {
      setError("Please add your name and a valid email.");
      return;
    }
    setSubmitting(true);
    const r = await addContact(leadId, { name, email, phone: phone || undefined });
    setSubmitting(false);
    if (r.ok) setSent(true);
    else setError("We couldn't save that just now. Please try again.");
  }

  if (sent) {
    return (
      <section className="mt-10 rounded-2xl border border-moss/30 bg-moss/6 p-6">
        <p className="font-serif text-xl text-ink">Thanks, {name.split(" ")[0]} — you&apos;re in.</p>
        <p className="mt-2 text-[15px] text-muted">
          {qualified
            ? "A planner will reach out shortly. Prefer to talk now? Grab a time below."
            : "We&apos;ll be in touch by email with a first read on your trip."}
        </p>
        {qualified && bookingUrl && (
          <Link
            href={bookingUrl}
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-moss px-6 py-3 text-sm font-medium text-paper transition-colors hover:bg-moss/90"
          >
            Book a planning call
          </Link>
        )}
      </section>
    );
  }

  return (
    <section className="mt-10 rounded-2xl border border-hairline bg-surface p-6">
      <p className="font-serif text-xl text-ink">
        {qualified ? "Want a planner to build this out?" : "Want us to keep you posted?"}
      </p>
      <p className="mt-1 text-sm text-muted">
        Leave your details and we&apos;ll take it from here. No spam, no obligation.
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Name"
          autoComplete="name"
          className="w-full rounded-lg border border-hairline bg-paper px-3 py-2.5 text-ink outline-none focus-visible:border-moss"
        />
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          autoComplete="email"
          inputMode="email"
          className="w-full rounded-lg border border-hairline bg-paper px-3 py-2.5 text-ink outline-none focus-visible:border-moss"
        />
        <input
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Phone (optional)"
          autoComplete="tel"
          inputMode="tel"
          className="w-full rounded-lg border border-hairline bg-paper px-3 py-2.5 text-ink outline-none focus-visible:border-moss sm:col-span-2"
        />
      </div>

      {error && <p className="mt-2 text-sm text-clay">{error}</p>}

      <button
        type="button"
        onClick={submit}
        disabled={submitting}
        className="mt-4 inline-flex items-center gap-2 rounded-full bg-moss px-6 py-3 text-sm font-medium text-paper transition-colors hover:bg-moss/90 disabled:opacity-60"
      >
        {submitting ? "Sending…" : qualified ? "Have a planner reach out" : "Keep me posted"}
      </button>
    </section>
  );
}
