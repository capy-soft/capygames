# Design plan — Capygames

Direction: Yuzu paper — warm off-white paper, ink-brown type and one citrus
accent, with rounded Japanese gothic type; calm and tactile, like a puzzle book.
(Shipped before capy-web; recorded here on 2026-12-16 as the baseline. Changes
keep this direction: no rebrand.)

## Tokens

Custom properties in `src/app/globals.css`, with a light and a dark set. Dark
mode follows the system unless the theme toggle sets `data-theme` on `<html>`;
an inline script in the layout applies it before paint.

| Token                 | Light             | Dark              | Role                                   |
| --------------------- | ----------------- | ----------------- | -------------------------------------- |
| `--paper`             | #f5f3ee           | #1a1714           | Page background                        |
| `--card`              | #ffffff           | #242018           | Cards, boards, inputs                  |
| `--ink`               | #241e18           | #f0ebe3           | Text                                   |
| `--ink-soft`          | #6e665b           | #9e9588           | Secondary text                         |
| `--ink-faint`         | #a39b8d           | #5e5850           | Hints, disabled                        |
| `--line` / `--line-2` | #e7e2d8 / #d8d2c5 | #2d2924 / #3a352f | Borders, grid lines                    |
| `--yuzu`              | #f3a220           | same              | Accent: buttons, selection, highlights |
| `--yuzu-deep`         | #d38d1b           | same              | Accent text, entered digits            |
| `--yuzu-wash` / `-2`  | #fcebd6 / #fbf3e6 | 22% / 10% yuzu    | Selected and peer cells                |

Text tokens, all at least 4.5:1 on paper, card and the washes:

| Token        | Light                  | Dark          | Role                                                   |
| ------------ | ---------------------- | ------------- | ------------------------------------------------------ |
| `--yuzu-ink` | #9c5c00 (4.8 on paper) | #f3a220 (8.5) | Accent text: eyebrows, links, wordmark, entered digits |
| `--on-yuzu`  | #241e18                | same          | Text on yuzu fills: buttons, badges (6.0 on yuzu-deep) |
| `--danger`   | #b3402a                | #e0694d       | Errors, conflicting digits                             |

Rules: yuzu and yuzu-deep are for fills, borders and strokes only, never
text. Primary buttons are yuzu-deep with `--on-yuzu` text, turning black with
white text on hover. `--ink-faint` is for borders and disabled controls;
readable secondary text uses `--ink-soft` (5.1 light, 5.5 dark). Before this,
yuzu text ran at 1.9–2.8:1 and white button text at 2.8:1.

Theme colour (browser chrome, OG image): #F2922B, in `src/lib/brand.ts`.

Type: Zen Maru Gothic (display, numbers in cells, buttons) and Zen Kaku Gothic
New (body), both through `next/font` as `--maru` and `--kaku`. Tabular numerals
in timers and grids.

Radius: 18px cards (`--radius`), 12px controls (`--radius-sm`), full pills for
chips. Elevation: `--shadow` on cards and boards only; `--shadow-sm` on tiles
at rest.

## Motion

Every rule below is a feature to keep. Durations are short (0.05–0.3s) with
ease or a slight overshoot for pop-ins. Under `prefers-reduced-motion` a
global rule in `globals.css` makes them instant: the states still change.

- **Hub tiles:** lift (transform), shadow and border colour on hover over
  0.16s; the corner arrow (`::after`) slides on hover over 0.18s; focus ring.
- **Start screen:** scrim fades in (0.2s); card pops in (0.26s overshoot); Play
  button colour on hover and press; back link on hover.
- **Win overlay (Sudoku and shared):** fade in (0.3s); card pops (0.3s
  overshoot).
- **Game boards:** cell background on selection (Sudoku and Kakuro 0.08s,
  Nonogram 0.05s); Nonogram clue colour when a line is satisfied (0.1s);
  Bridges island fill and stroke when complete or over (0.12s).
- **Game toolbars and number pad:** tool and action buttons change background,
  colour and border on hover (0.12s); digits also on press; focus rings.
- **Header:** theme toggle and avatar on hover and focus; sign-in and
  sign-out buttons, user menu items and text links on hover.
- **Auth forms:** input border on focus; buttons on hover, press and focus;
  OAuth buttons on hover and focus.
- **Content pages:** chips, buttons and ghost buttons on hover; nudge CTA on
  hover and focus.

## Components

- **Header:** logo, theme toggle, user menu (sign in, or avatar with history,
  billing and sign out). No page navigation yet; play and auth pages have no
  way back other than the logo.
- **Hub:** a grid of game tiles with today's status (not started, in
  progress, solved with time). On mobile the tiles stack to about three
  screens.
- **Play:** start screen over a hidden board, then the board, timer and
  toolbar; a win card with the time, streak and best. Guests see nudges to
  sign up, free accounts to go Premium.
- **Content:** how-to-play per game, archive calendar, Premium page with
  plans, history table.
- **Auth:** card forms for sign in, sign up, choose username, forgot and
  reset password.

## Imagery

No photography. The logo is the yuzu tile mark (`favicon.svg`). Puzzles are
drawn in SVG (Bridges) or CSS grids. OG images are generated per game.

## Signature

The yuzu tile mark and the hub tiles that lift with a sliding arrow: playful,
but everything around the boards stays quiet so the puzzle is the focus.
