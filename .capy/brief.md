---
site: Capygames
slug: capygames
status: approved
approved: 2026-06-25
repo: capy-soft/capygames
---

# Capygames — site brief

Capysoft's own product, not a client site. It launched on 2026-06-25, before
capy-web, and was converted to a capy-web site in December 2026. This brief
records the site as it stands; the original plan is in
`capygames-porting-brief.md` and `ROADMAP.md`, kept for history.

## Delivery plan

- Build first: n/a (live)
- Check-ins: n/a
- Testing before the design is approved: n/a (approved)
- Changes on the live site: review before merge. Each PR stops for review
  before merge, and again before production validation.

## Business

- What it is: daily logic puzzles (Nonogram, Nonomini, Sudoku, Kakuro,
  Bridges) in the browser, a new puzzle in each game every day.
- Trading name: Capygames, by Capysoft.
- Schema.org type: Organization; the site is a WebSite with game pages.
- Location: online only.

## Audience and goal

- Primary audience: people who play a daily puzzle as a habit, on phone or
  desktop, often in a short break.
- **Primary conversion:** create a free account (keeps times and streaks
  across devices). Secondary: Premium, which opens the archive of past
  puzzles ($2.99 a month or $24 a year).

## Pages (sitemap)

| Path                                | Purpose                                                 |
| ----------------------------------- | ------------------------------------------------------- |
| `/`                                 | Today's puzzles and the player's progress               |
| `/play/<game>`                      | Today's puzzle in one game                              |
| `/play/<game>/<date>`               | A past puzzle (Premium)                                 |
| `/how-to-play/<game>`               | Rules, tips and FAQ per game                            |
| `/archive`                          | Calendar of past puzzles                                |
| `/premium`                          | Plans and checkout                                      |
| `/signup`, `/login`, password reset | Accounts                                                |
| `/history`                          | The player's times and streaks (signed in, not indexed) |

## Navigation

- Agreed for the conversion: Today · Archive · How to play · Premium, with
  Sign up as the header action, a mobile menu, a footer, and the header on the
  play and auth pages.

## Brand

- Logo: the yuzu tile mark, `favicon.svg` (vector).
- Colors and type: see `.capy/design.md`. Not to be rebranded; every hover,
  transition and animation stays.

## Capabilities and integrations

- Accounts and data (Supabase): guests play today's puzzles with progress in
  the browser; accounts keep times and streaks; solves are checked on the
  server.
- Payments (Stripe): Premium subscriptions through Checkout and the customer
  portal; a $0 admin plan for staff.
- Analytics: Vercel Web Analytics on, with custom events (see
  `docs/setup.md`). Speed Insights off.

## Domain and launch

- Live at capygames.vercel.app. No custom domain yet.

## Decisions log

- 2026-06-25: Launched on capygames.vercel.app (Capysoft).
- 2026-12-16: Each day's puzzle starts at the player's local midnight, from
  the browser's time zone (Capysoft).
- 2026-12-16: Production uses live Stripe prices on purpose; previews use the
  Stripe sandbox, with the long-lived `staging` branch as its webhook
  endpoint (Capysoft).
- 2026-12-16: Previews get a second free Supabase project rather than
  Supabase branching, which needs the Pro plan (Capysoft).
- 2026-12-16: Repo moved to the capy-soft org and converted to a capy-web
  site; design changes welcome, no rebrand, keep every hover and visual
  effect (Capysoft).
- 2026-12-16: AA contrast: yuzu stays for fills, a darker yuzu for text, and
  dark text on yuzu buttons (Capysoft).

## Assumptions

- Accounts, friends, leaderboards and a better archive are the next stage of
  work, after the conversion.

## Open items

- [ ] Decide whether Production keeps the `STORAGE_` Supabase connection (it
      points at the production project).
- [ ] Point Supabase Auth email at SES before promoting signups.
