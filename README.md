# Capygames

Daily logic puzzles: Nonogram, Nonomini, Sudoku, Kakuro and Bridges. Free
accounts keep streaks and times; Premium opens the archive.

Built with Next.js, Supabase and Stripe on Vercel. See `CLAUDE.md` for
conventions and `docs/setup.md` for the Supabase, Stripe and Vercel dashboard
settings.

## Setup

```bash
corepack enable
pnpm install
vercel link --yes --team capysoft --project capygames
vercel env pull .env.local
pnpm dev
```

Vercel doesn't hand out its sensitive values, so the pulled `.env.local` has no
database. For a working local site, run Supabase locally (needs Docker):

```bash
pnpm exec supabase start -x studio,imgproxy,storage-api,realtime,edge-runtime,logflare,vector,mailpit,supavisor,postgres-meta
pnpm exec supabase status -o env
```

Put its `API_URL`, `ANON_KEY` and `SERVICE_ROLE_KEY` in `.env.local` as
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and
`SUPABASE_SERVICE_ROLE_KEY`. `supabase start` applies the migrations; puzzles
come from `pnpm exec tsx scripts/seed.ts`, which reads `.env.local`. `pnpm exec supabase stop` shuts it down.

## Scripts

- `pnpm dev`: local development
- `pnpm check`: typecheck, lint, format check and unit tests
- `pnpm verify`: `check`, production build, and Playwright against the build
- `BASE_URL=<url> pnpm test:e2e`: the e2e suite against a deployment
- `pnpm test:db`: migrations and RPCs against a throwaway Postgres
- `pnpm migrate`: apply migrations to `DATABASE_URL` (production is by hand)
- `pnpm supabase:types`: regenerate the database types after a migration

## Deploying

Merges to `main` deploy to production; pull requests get preview deployments
on their own Supabase project and the Stripe sandbox. The E2E workflow runs
the Playwright suite against every deployment Vercel reports.
