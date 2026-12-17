@AGENTS.md

# Capygames

Daily logic puzzles (Nonogram, Nonomini, Sudoku, Kakuro, Bridges) with free
accounts and a paid Premium archive. Built and maintained with the capy-web
plugin. `.capy/site.json` records the repo, Vercel project, integrations and
stage. `.capy/brief.md` is the brief and `.capy/design.md` the design plan:
read both before changing content or visuals.

Every change goes through `/capy-web:work` (Claude picks it up when you just
ask), following the `capy-web:standards` skill. History is the git log and
merged PRs.

## Commands

| Command                    | What it does                                                         |
| -------------------------- | -------------------------------------------------------------------- |
| `pnpm dev`                 | Local dev server                                                     |
| `pnpm check`               | Typecheck, lint, format check, unit tests                            |
| `pnpm verify`              | `check` + production build + e2e against the local build             |
| `pnpm test:e2e`            | Playwright; set `BASE_URL` to test a deployment                      |
| `pnpm test:db`             | Migrations and RPCs against a throwaway Postgres (Docker)            |
| `pnpm migrate [--dry-run]` | Apply pending migrations to the database in `DATABASE_URL`           |
| `pnpm supabase:types`      | Regenerate `src/lib/supabase/database.types.ts` from the local stack |
| `vercel env pull`          | Refresh `.env.local` from Vercel (never edit it by hand)             |

## This site

- **Supabase**, not Payload or Neon: auth, Postgres with RLS, and the
  `record_solve`/`start_puzzle` RPCs. Schema changes are SQL migrations in
  `supabase/migrations/`; after one, run `pnpm supabase:types` and commit the
  regenerated types. Server code that bypasses RLS uses
  `createServiceClient()` from `src/server/supabase-service.ts`.
- **Three databases.** Production (`ughgryiolpyfifnxgzem`) is migrated only by
  hand with `pnpm migrate`. Previews use a second Supabase project, connected
  for Preview only with `STORAGE_`-prefixed variables (`src/env.ts` falls back
  to them); `pnpm build` migrates it first, and `src/instrumentation.ts` seeds
  its puzzles. Both refuse the production ref. Locally, `supabase start` runs
  the stack in Docker; see the README.
- **Puzzles are deterministic.** `src/lib/puzzles/catalog.ts` derives each
  day's puzzle from the date. A change there changes puzzles people may
  already have played: compare `puzzleFor` output before and after for every
  game over a few thousand days, and expect zero differences unless the change
  is meant to alter puzzles (stored rows are never overwritten).
- **Solves are checked on the server.** `/api/complete` validates the
  submission against the stored solution with the same `src/lib/games/*`
  logic the client uses, and ranks a solve only if the server clock agrees.
- **Stripe.** Production uses live prices; Preview uses the sandbox account.
  The `staging` branch is long-lived: its alias is the sandbox webhook's
  endpoint, so keep it and redeploy it after webhook changes. Only the webhook
  writes `subscriptions`. `docs/setup.md` has the dashboard settings for
  Supabase, Stripe and Vercel.
- **Styling** is CSS modules on the custom properties in
  `src/app/globals.css` (no Tailwind yet). Keep every hover, transition and
  animation when restyling; `.capy/design.md` lists them.
