@AGENTS.md

# Trip Intake

A guided seven-step trip-intake questionnaire. Each answer constrains the next
question, so the user never sees an option impossible for their dates, duration,
or budget. Output is a normalized `TripBrief` + a lead-qualification flag, with
an AI-generated traveler review for the admin.

Built to a detailed product spec (see the original brief). **Stack:** Next.js 16
(App Router, note: spec said 15 — `@latest` installed 16, App Router identical),
TypeScript, Tailwind v4, Zustand (`persist` → `sessionStorage`), Zod v4, Motion,
AI SDK (Vercel AI Gateway), Supabase (optional), Resend (optional).

## Commands
- `pnpm dev` — dev server
- `pnpm test` — Vitest (logic unit tests)
- `pnpm typecheck` — `tsc --noEmit`
- `pnpm build` — production build

## Architecture
- `lib/schema.ts` — Zod schemas + inferred types. **The contract**; client and
  server both validate against it.
- `lib/store.ts` — Zustand store + step-completion helpers driving the route guard.
- `lib/steps.ts` — the seven-step order; single source of truth.
- `lib/data/*` — the seeded catalog (30 destinations), activity + accommodation
  metadata. **Seasonality and cost floors are placeholder data the team owns.**
- `lib/logic/*` — pure, unit-tested: `ranking` (destination bands), `feasibility`
  (stop cap, transfer share, "pairs well"), `budget` (tier derivation),
  `seasonality`, `qualify` (deterministic lead score, spec §6).
- `lib/ai/review.ts` — AI traveler review via `generateObject` through the AI
  Gateway. **Enrichment only — it does NOT drive qualification/routing.**
- `lib/leads.ts` — lead storage: Supabase if configured, else `.data/leads.json`.
- `app/plan/[step]/` — dynamic step shell; `StepController` guards access and
  redirects to the earliest incomplete step.
- `app/actions/submit.ts` — server action: re-validate → derive tier → qualify →
  AI review → store → notify → return `{ qualified }` (client branches to
  `/booking` or `/thanks`).
- `app/admin/` — password-gated (env `ADMIN_PASSWORD`; open if unset) lead
  dashboard showing qualification + AI review.

## Key decisions
- **Qualification is deterministic** (rule-based, spec §6) so routing is reliable
  and testable. AI adds a qualitative read for planners; it never gates.
- Env-gated integrations **no-op cleanly without credentials** — the full flow +
  local lead storage work in dev with zero setup. See `.env.example`.

## Config
Copy `.env.example` → `.env.local`. All optional in dev. For AI review set
`AI_GATEWAY_API_KEY` (Vercel AI Gateway); model via `AI_REVIEW_MODEL`
(default `anthropic/claude-haiku-4.5`). For production lead storage set the
Supabase vars and apply `supabase/migrations/0001_submissions.sql`.
