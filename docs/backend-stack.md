# Backend stack — AI Studio (2026-12-20 audit)

Env-gated only; no secrets in code/chat. Owner pastes keys in Vercel.

## Already live in code
- Cloudflare Turnstile (`lib/turnstile.ts`, widget component):
  enforced only when `TURNSTILE_SECRET_KEY` +
  `NEXT_PUBLIC_TURNSTILE_SITE_KEY` are set. Owner tap: create widget
  in Cloudflare dashboard for the live domain, paste both in Vercel.
- Paddle Billing (merchant of record): checkout + webhook in code,
  env-gated (`PADDLE_API_KEY`, `PADDLE_WEBHOOK_SECRET`,
  `PADDLE_PRICE_ID`, optional `PADDLE_PRICE_ID_YEARLY`, `PADDLE_ENV`).
- Vercel Analytics, consent-gated (`GatedAnalytics`).
- Prisma + Supabase Postgres (shared DB with PDF Tools Hub).

## Dodo Payments — deferred
Paddle already covers worldwide MoR checkout; a second MoR duplicates
webhook/plan-sync complexity for no new capability. Dodo (Nepal
accepted, per-sale fees, not free) is now wired in LeadsForceGen —
reuse that pattern here only if Paddle onboarding/payout fails.
Owner tap if ever: Dodo product + `DODO_PAYMENTS_API_KEY` /
`DODO_PAYMENTS_WEBHOOK_KEY` / `DODO_PRODUCT_*` in Vercel.

## PostHog — deferred (no duplicate analytics)
Vercel Analytics already counts traffic consent-gated. PostHog would
only add product funnels; add later if funnel questions arise, using
the privacy-safe pageview-only pattern from LeadsForceGen
(`NEXT_PUBLIC_POSTHOG_KEY`/`NEXT_PUBLIC_POSTHOG_HOST`, no autocapture/
recording/identify). Owner tap then: PostHog project + Vercel env.

## Neon — option documented, not switched
DB is the SHARED Supabase Postgres (AI Studio + PDF Tools Hub, same
`DATABASE_URL`); Supabase also provides Auth. Neon is plain Postgres:
it cannot replace Supabase Auth, and switching the shared DB affects
both sites at once. If ever migrating: create Neon project, set
pooled `DATABASE_URL` (with `?sslmode=require&pgbouncer=true`-style
pooler host `-pooler`) in BOTH Vercel projects, keep a direct
(non-pooler) URL for `prisma db push`/migrations only, migrate data,
test both sites. Do not add `directUrl` to the schema until then —
an unset env var can break `prisma generate` in CI/builds.

## Cloudflare beyond Turnstile — deferred
R2: generated media is delivered direct; no durable user-file store
needed yet. Workers AI: existing provider chain covers generation.
Revisit if storage/AI cost becomes the bottleneck.

## GitHub / OpenCode
CI added (`.github/workflows/ci.yml`): npm ci, vitest, lint, tsc,
build (prisma generate runs in build; no DB/secrets needed).
`opencode.json` points OpenCode at this doc + AGENTS.md.

## DB matrix update (Neon integration, 2026-12-20)
- Primary: Supabase (Auth + shared Postgres via Prisma `DATABASE_URL`).
- Neon: SUPPORTED env-gated as Prisma Postgres — schema now declares
  `directUrl = env("DIRECT_URL")` (verified: `prisma generate` and
  client init pass with DIRECT_URL unset, so current Supabase setup
  is unbroken). Activation (owner, only if moving DB): create Neon
  project -> pooled connection string (host contains `-pooler`) as
  `DATABASE_URL` + direct (non-pooler) string as `DIRECT_URL` in BOTH
  this site and its sister site (shared DB!) -> migrate data ->
  `npx prisma db push` uses DIRECT_URL -> test both sites. Supabase
  Auth stays regardless; only the Postgres host changes.
- Health: `/api/health` reports `{db:{configured,provider,
  directConfigured}}` — provider label only (neon/supabase/postgres),
  never host or credentials (`lib/db-provider.ts`, unit-tested).
