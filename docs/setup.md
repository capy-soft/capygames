# Capygames — accounts, Premium, SEO and analytics setup

## Access tiers

|                                                  | Guest                 | Free account | Premium |
| ------------------------------------------------ | --------------------- | ------------ | ------- |
| Today's puzzle, all games                        | ✓                     | ✓            | ✓       |
| Streaks, best times, history (`/history`)        | — (this browser only) | ✓            | ✓       |
| Past puzzles (`/archive`, `/play/<game>/<date>`) | —                     | —            | ✓       |

Enforced on the server in `src/server/viewer.ts` (`getViewer`) and `src/lib/viewer.ts` (`canPlayDate`), used by
`/play/[game]/[date]`, `/api/complete` and `/api/puzzle/[game]`. Premium is read
from the `subscriptions` table, which only the Stripe webhook writes.

## Environment variables

| Name                                                                                     | Where                                               | Notes                                                                                                            |
| ---------------------------------------------------------------------------------------- | --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Production, Development                             | The production project. Preview gets the `STORAGE_` variables of its own project instead. See "Preview database" |
| `NEXT_PUBLIC_SITE_URL`                                                                   | Production                                          | `https://capygames.vercel.app` (or the custom domain once added)                                                 |
| `CRON_SECRET`                                                                            | Production                                          | Any long random string; Vercel Cron sends it to `/api/cron/puzzles`                                              |
| `STRIPE_SECRET_KEY`                                                                      | Production (live), Preview (test)                   | Restricted key                                                                                                   |
| `STRIPE_WEBHOOK_SECRET`                                                                  | Production (live endpoint), Preview (test endpoint) | From the webhook endpoints below                                                                                 |
| `STRIPE_PRICE_MONTHLY`, `STRIPE_PRICE_YEARLY`, `STRIPE_PRICE_ADMIN`                      | Production (live prices), Preview (test prices)     | $2.99/month, $24/year, and the $0 admin plan. Price IDs belong to one mode, so each environment needs its own    |

## One-time dashboard steps

### Supabase

1. Schema changes are migrations in `supabase/migrations/`. With `DATABASE_URL` in `.env.local`:
   `pnpm migrate --dry-run` lists pending ones; `pnpm migrate` applies them. The first run
   on the existing production database is `pnpm migrate --baseline`, which records the baseline
   as already applied. `pnpm test:db` checks them against a local Postgres (see `scripts/db.test.ts`).
2. Auth → URL configuration (production project): Site URL `https://capygames.vercel.app`; redirect
   URL `https://capygames.vercel.app/**` (add the custom domain once there is one). Not the preview
   wildcard: `*-capysoft.vercel.app` matches every preview of every project on the team, and previews
   have their own project. A redirect Supabase doesn't allow falls back to the Site URL, which a new
   project sets to `http://localhost:3000`.
3. Auth → Emails → Confirm signup: change the link to
   `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/`
   and Reset password to
   `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`.
   Optional but recommended: links then work when opened in a different browser
   (the default `?code=` links only work in the browser that signed up).
4. Auth → SMTP: the built-in sender is rate-limited to a few emails an hour. Point it at
   SES (the Trellis sender) before promoting signups.

### Preview database

Previews use a second, free Supabase project, connected to the Vercel project for Preview
only through the Supabase integration (variables prefixed `STORAGE_`). Test purchases and test
accounts never touch production. Free projects pause after a week without traffic; restore it
from the dashboard before testing.

1. Preview must not have the plain `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` or
   `SUPABASE_SERVICE_ROLE_KEY`: those win over the `STORAGE_` ones (`src/env.ts`).
2. Migrations apply themselves: `pnpm build` first runs `scripts/migrate-preview.ts`, which on
   preview builds applies pending migrations to the preview database and refuses the production
   project. To run them by hand, put its Session pooler URI in `.env.preview.local` as
   `DATABASE_URL` and run `pnpm migrate --env .env.preview.local`.
3. Auth → URL configuration: Site URL `https://capygames-git-staging-capysoft.vercel.app`; redirect
   URLs `https://*-capysoft.vercel.app/**` and `http://localhost:3113/**`. Turning off
   "Confirm email" makes test signups quicker.
4. Puzzles fill themselves: `src/instrumentation.ts` inserts two weeks either side of today when
   a preview starts, and skips the production project.

### Stripe

1. Product "Capygames Premium" with recurring prices $2.99 monthly and $24 yearly, plus the
   $0 admin plan, in live mode and again in test mode. Admin access: add a subscription on
   the admin price to the user's customer in Stripe (set `user_id` in its metadata if they
   have never opened checkout). Keep the admin product out of the customer portal's plan list.
2. Live webhook endpoint `https://capygames.vercel.app/api/stripe/webhook`; a test-mode endpoint
   on the preview being tested, with `?x-vercel-protection-bypass=<secret>`. Both with events
   `checkout.session.completed`, `customer.subscription.created`,
   `customer.subscription.updated`, `customer.subscription.deleted`.
3. Customer portal: enable cancel and payment-method updates.
4. Local testing: `stripe listen --forward-to localhost:3000/api/stripe/webhook`.

### Vercel

1. Analytics → Web Analytics is on. Speed Insights is off: to turn it on, enable it for the
   project, then set `vercel.speedInsights` to true in `.capy/site.json` (the layout renders
   each script only when its flag is on, so a disabled product never 404s).
2. Custom events need the Pro plan (the team is on it if other projects show events).

## Puzzles

`src/lib/puzzles/catalog.ts` derives each day's puzzle deterministically from a small
set of base puzzles plus validity-preserving symmetries. `pnpm exec tsx scripts/seed.ts [days] [from]`
inserts missing days; the daily cron keeps 60 days ahead. Existing rows are never overwritten.
Nonogram/Nonomini only have 4–5 base pictures, so more hand-made art is the next content win.

## Custom analytics events

Client (`src/lib/analytics.ts`): `signup_submitted`, `signup_email_sent`, `oauth_started`,
`login_succeeded`, `login_failed{reason}`, `username_chosen`, `password_reset_requested`,
`password_reset_completed`, `signed_out`, `game_started{game,tier,archive}`,
`game_solved{game,tier,archive,seconds,assisted}`, `game_solve_failed{game,status}`,
`nudge_shown{placement,kind}`, `nudge_clicked{placement,kind}`, `archive_locked_viewed{tier,game}`,
`upgrade_viewed{tier,from}`, `checkout_started{plan,signedIn}`.

Server (`src/server/analytics.ts`): `solve_recorded{game,tier,archive}`, `solve_rejected{game}`,
`archive_blocked{game,tier}`, `subscription_activated{price}`, `subscription_canceled`.

Funnels worth building: `nudge_shown → nudge_clicked → signup_submitted → signup_email_sent`
(and confirm rate via `username_chosen`/first `game_solved` with tier=free), and
`upgrade_viewed → checkout_started → subscription_activated`.
