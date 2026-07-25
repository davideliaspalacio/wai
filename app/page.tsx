import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[640px] flex-col justify-center px-5 py-16">
      <p className="tabular text-xs uppercase tracking-[0.2em] text-muted">
        Trip intake
      </p>

      <h1 className="mt-5 font-serif text-[3rem] leading-[1.03] text-ink sm:text-[3.75rem]">
        Let&apos;s shape the trip before we price it.
      </h1>

      <p className="mt-5 max-w-prose text-[17px] leading-relaxed text-muted">
        Seven quick questions. Each one narrows the next, so you only ever see
        what actually works — for your dates, your budget, and the time you have.
      </p>

      <div className="mt-10 flex items-center gap-5">
        <Link
          href="/plan/when"
          className="inline-flex items-center gap-2 rounded-full bg-moss px-6 py-3 text-sm font-medium text-paper transition-colors hover:bg-moss/90"
        >
          Start planning
        </Link>
        <span className="tabular text-sm text-muted">
          ~4 minutes · nothing books yet
        </span>
      </div>

      {/* a quiet echo of the route rail */}
      <div className="mt-16 flex items-center gap-2" aria-hidden>
        <span className="h-1.5 w-1.5 rounded-full bg-moss" />
        <span className="h-px w-10 bg-hairline" />
        <span className="h-1.5 w-1.5 rounded-full border border-hairline bg-paper" />
        <span className="h-px w-10 bg-hairline" />
        <span className="h-1.5 w-1.5 rounded-full border border-hairline bg-paper" />
        <span className="h-px w-10 bg-hairline" />
        <span className="h-1.5 w-1.5 rounded-full border border-hairline bg-paper" />
      </div>
    </main>
  );
}
