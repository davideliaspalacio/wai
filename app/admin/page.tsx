import Link from "next/link";
import { isAdmin, adminPasswordRequired } from "@/lib/admin-auth";
import { listLeads, leadsBackend, type StoredLead } from "@/lib/leads";
import { destinationName } from "@/lib/data/destinations";
import { TIER_META } from "@/lib/logic/budget";
import { adminLogin, adminLogout } from "./actions";
import { cn } from "@/lib/cn";

export const dynamic = "force-dynamic"; // never cache the lead list

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ e?: string }>;
}) {
  if (!(await isAdmin())) {
    const { e } = await searchParams;
    return <LoginForm error={e === "1"} />;
  }

  const leads = await listLeads();
  const qualified = leads.filter((l) => l.qualified).length;
  const backend = leadsBackend();

  return (
    <main className="mx-auto w-full max-w-[900px] px-5 py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="tabular text-xs uppercase tracking-[0.2em] text-muted">
            Trip intake · admin
          </p>
          <h1 className="mt-2 font-serif text-[2.5rem] leading-none text-ink">Leads</h1>
        </div>
        {adminPasswordRequired() && (
          <form action={adminLogout}>
            <button className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">
              Sign out
            </button>
          </form>
        )}
      </div>

      <div className="mt-8 grid grid-cols-3 gap-4">
        <Metric label="Total leads" value={leads.length} />
        <Metric label="Qualified" value={qualified} accent />
        <Metric label="Nurture" value={leads.length - qualified} />
      </div>
      <p className="tabular mt-3 text-xs text-muted">
        store: {backend}
        {backend === "local" && " (dev file — configure Supabase for production)"}
      </p>

      <div className="mt-10 space-y-3">
        {leads.length === 0 ? (
          <div className="rounded-xl border border-hairline bg-surface p-8 text-center text-muted">
            No leads yet. Complete the{" "}
            <a href="/plan/when" className="text-moss underline-offset-4 hover:underline">
              intake flow
            </a>{" "}
            and they&apos;ll show up here.
          </div>
        ) : (
          leads.map((lead) => <LeadRow key={lead.id} lead={lead} />)
        )}
      </div>
    </main>
  );
}

function Metric({ label, value, accent }: { label: string; value: number; accent?: boolean }) {
  return (
    <div className="rounded-xl border border-hairline bg-surface p-4">
      <div className={cn("tabular text-3xl", accent ? "text-moss" : "text-ink")}>{value}</div>
      <div className="mt-1 text-xs uppercase tracking-wider text-muted">{label}</div>
    </div>
  );
}

function LeadRow({ lead }: { lead: StoredLead }) {
  const b = lead.brief;
  const dests = b.destinations.openToSuggestions
    ? "Open to suggestions"
    : b.destinations.selected.map(destinationName).join(", ");

  return (
    <Link
      href={`/admin/${lead.id}`}
      className="group block rounded-xl border border-hairline bg-surface p-5 transition-colors hover:border-ink/30"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="font-medium text-ink">{lead.name}</h2>
            <span
              className={cn(
                "tabular rounded-full px-2 py-0.5 text-[11px] font-medium",
                lead.qualified ? "bg-moss/12 text-moss" : "bg-ink/6 text-muted",
              )}
            >
              {lead.qualified ? "qualified" : "nurture"} · {lead.score}
            </span>
          </div>
          <p className="mt-1 truncate text-sm text-muted">{dests}</p>
          <p className="tabular mt-1 text-xs text-muted">
            {b.duration.nights} nts · {TIER_META[b.budget.tier].label} · {b.pace} ·{" "}
            {b.budget.currency} {b.budget.perPerson.toLocaleString()}/pp
            {lead.review && ` · ${lead.review.fit} fit`}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <time className="tabular text-xs text-muted">
            {new Date(lead.createdAt).toLocaleDateString()}
          </time>
          <span className="text-muted transition-transform group-hover:translate-x-0.5">→</span>
        </div>
      </div>
    </Link>
  );
}

function LoginForm({ error }: { error: boolean }) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[400px] flex-col justify-center px-5">
      <p className="tabular text-xs uppercase tracking-[0.2em] text-muted">Trip intake</p>
      <h1 className="mt-3 font-serif text-[2.5rem] leading-none text-ink">Admin</h1>
      <form action={adminLogin} className="mt-6">
        <label className="mb-1.5 block text-sm text-muted">Password</label>
        <input
          type="password"
          name="password"
          autoFocus
          className="w-full rounded-lg border border-hairline bg-surface px-3 py-2.5 text-ink outline-none focus-visible:border-moss"
        />
        {error && <p className="mt-2 text-sm text-clay">That password didn&apos;t match.</p>}
        <button className="mt-4 w-full rounded-full bg-moss px-6 py-3 text-sm font-medium text-paper hover:bg-moss/90">
          Sign in
        </button>
      </form>
    </main>
  );
}
