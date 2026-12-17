/**
 * Seed daily puzzles for every game.
 *
 *   pnpm exec tsx scripts/seed.ts            # today + 60 days
 *   pnpm exec tsx scripts/seed.ts 90         # today + 90 days
 *   pnpm exec tsx scripts/seed.ts 30 2026-12-01
 *
 * Only inserts missing (game, play_date) rows; never overwrites a puzzle.
 * Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local.
 * Production also tops itself up daily through /api/cron/puzzles.
 */
import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';

import { ensurePuzzles } from '../src/lib/puzzles/catalog';
import type { Database } from '../src/lib/supabase/database.types';

config({ path: '.env.local' });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local');
  process.exit(1);
}

const days = Number(process.argv[2] ?? 60);
const from = process.argv[3] ?? new Date().toISOString().slice(0, 10);

const supabase = createClient<Database>(url, key, {
  auth: { autoRefreshToken: false, persistSession: false },
});

ensurePuzzles(supabase, from, days)
  .then(({ inserted, checked }) =>
    console.log(`✓ ${inserted} puzzles inserted (${checked} game-days checked from ${from})`),
  )
  .catch((e: unknown) => {
    console.error((e as Error).message);
    process.exit(1);
  });
