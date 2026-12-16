# Capygames — accounts, Premium, SEO and analytics setup

## Access tiers

| | Guest | Free account | Premium |
| --- | --- | --- | --- |
| Today's puzzle, all games | ✓ | ✓ | ✓ |
| Streaks, best times, history (`/history`) | — (this browser only) | ✓ | ✓ |
| Past puzzles (`/archive`, `/play/<game>/<date>`) | — | — | ✓ |

Enforced on the server in `lib/viewer.ts` (`getViewer`, `canPlayDate`), used by
`/play/[game]/[date]`, `/api/complete` and `/api/puzzle/[game]`. Premium is read
from the `subscriptions` table, which only the Stripe webhook writes.

## Environment variables

| Name | Where | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Production **and Preview** | Preview currently lacks the two keys, so preview deploys can't sign in |
| `NEXT_PUBLIC_SITE_URL` | Production | `https://capygames.vercel.app` (or the custom domain once added) |
| `CRON_SECRET` | Production | Any long random string; Vercel Cron sends it to `/api/cron/puzzles` |
| `STRIPE_SECRET_KEY` | Production (live), Preview (test) | |
| `STRIPE_WEBHOOK_SECRET` | Production, Preview | From the webhook endpoint below |
| `STRIPE_PRICE_MONTHLY`, `STRIPE_PRICE_YEARLY` | Production, Preview | Price IDs for $2.99/month and $24/year |

## One-time dashboard steps

### Supabase
1. Schema changes are migrations in `supabase/migrations/`. With `DATABASE_URL` in `.env.local`:
   `npm run migrate -- --dry-run` lists pending ones; `npm run migrate` applies them. The first run
   on the existing production database is `npm run migrate -- --baseline`, which records the baseline
   as already applied. `npm run test:db` checks them against a local Postgres (see `scripts/test-db.ts`).
2. Auth → URL configuration: Site URL `https://capygames.vercel.app`; add redirect URLs
   `https://capygames.vercel.app/**`, `https://*-capysoft.vercel.app/**`, `http://localhost:3113/**`.
3. Auth → Emails → Confirm signup: change the link to
   `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/`
   and Reset password to
   `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`.
   Optional but recommended: links then work when opened in a different browser
   (the default `?code=` links only work in the browser that signed up).
4. Auth → SMTP: the built-in sender is rate-limited to a few emails an hour. Point it at
   SES (the Trellis sender) before promoting signups.

### Stripe
1. Product "Capygames Premium" with two recurring prices: $2.99 monthly, $24 yearly.
2. Webhook endpoint `https://capygames.vercel.app/api/stripe/webhook` with events
   `checkout.session.completed`, `customer.subscription.created`,
   `customer.subscription.updated`, `customer.subscription.deleted`.
3. Customer portal: enable cancel and payment-method updates.
4. Local testing: `stripe listen --forward-to localhost:3113/api/stripe/webhook`.

### Vercel
1. Analytics → enable Web Analytics and Speed Insights for the project.
2. Custom events need the Pro plan (the team is on it if other projects show events).

## Puzzles

`lib/puzzles/catalog.ts` derives each day's puzzle deterministically from a small
set of base puzzles plus validity-preserving symmetries. `npx tsx scripts/seed.ts [days] [from]`
inserts missing days; the daily cron keeps 60 days ahead. Existing rows are never overwritten.
Nonogram/Nonomini only have 4–5 base pictures, so more hand-made art is the next content win.

## Custom analytics events

Client (`lib/analytics.ts`): `signup_submitted`, `signup_email_sent`, `oauth_started`,
`login_succeeded`, `login_failed{reason}`, `username_chosen`, `password_reset_requested`,
`password_reset_completed`, `signed_out`, `game_started{game,tier,archive}`,
`game_solved{game,tier,archive,seconds,assisted}`, `game_solve_failed{game,status}`,
`nudge_shown{placement,kind}`, `nudge_clicked{placement,kind}`, `archive_locked_viewed{tier,game}`,
`upgrade_viewed{tier,from}`, `checkout_started{plan,signedIn}`.

Server (`lib/analytics-server.ts`): `solve_recorded{game,tier,archive}`, `solve_rejected{game}`,
`archive_blocked{game,tier}`, `subscription_activated{price}`, `subscription_canceled`.

Funnels worth building: `nudge_shown → nudge_clicked → signup_submitted → signup_email_sent`
(and confirm rate via `username_chosen`/first `game_solved` with tier=free), and
`upgrade_viewed → checkout_started → subscription_activated`.
