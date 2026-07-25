-- Trip Intake — submissions table (spec §2, §5.5).
-- One row per completed brief. The full normalized payload lives in `brief`
-- (jsonb); the flat columns exist for quick filtering/sorting in dashboards.

create table if not exists public.submissions (
  id          uuid primary key,
  created_at  timestamptz not null default now(),
  name        text        not null,
  email       text        not null,
  qualified   boolean     not null default false,
  score       integer     not null default 0,
  brief       jsonb       not null,
  review      jsonb                          -- AI traveler review (nullable)
);

create index if not exists submissions_email_idx on public.submissions (email);
create index if not exists submissions_qualified_idx on public.submissions (qualified);
create index if not exists submissions_created_at_idx on public.submissions (created_at desc);

-- Writes happen only via the service-role key in the server action, which
-- bypasses RLS. Enable RLS with no policies so nothing is readable/writable
-- from the anon/public key.
alter table public.submissions enable row level security;
