/**
 * Seed Bridges puzzles — run with: npx tsx scripts/seed-bridges.ts
 * Seeds 30 days of puzzles starting from today, cycling through 6 grids.
 */
import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";

config({ path: ".env.local" });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const supabase = createClient(url, key, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// Prototype puzzles — isl entries are [row, col, required_bridges]
const PROTO = [
  { w:7, h:7, isl:[[1,3,6],[4,3,6],[1,5,2],[6,3,3],[4,0,3],[6,0,1],[4,5,1],[2,0,2],[1,0,2]] },
  { w:7, h:7, isl:[[4,6,3],[4,2,3],[0,2,3],[4,0,3],[6,0,1],[2,0,2],[6,6,1],[0,0,2],[0,6,1],[0,4,1]] },
  { w:8, h:7, isl:[[6,2,3],[6,6,2],[2,2,6],[2,0,3],[0,2,3],[4,6,4],[2,6,4],[6,0,2],[4,2,1],[0,5,1],[0,0,1]] },
  { w:7, h:7, isl:[[5,6,3],[3,6,5],[5,3,4],[3,3,5],[3,1,2],[5,0,2],[0,1,1],[0,3,1],[0,6,1]] },
  { w:8, h:8, isl:[[0,3,4],[0,1,3],[3,3,4],[3,5,4],[5,5,2],[5,3,2],[3,7,1],[0,7,1],[2,1,2],[5,1,1],[3,1,1],[1,5,1]] },
  { w:7, h:8, isl:[[0,6,2],[4,6,5],[4,3,2],[7,6,3],[4,0,5],[7,2,3],[6,0,4],[0,0,2],[6,3,2],[7,0,2]] },
];

function convertPuzzle(proto: typeof PROTO[0]) {
  const islands = proto.isl.map(([row, col, count], id) => ({
    id,
    x: col,
    y: row,
    count,
  }));
  return {
    data: { islands, w: proto.w, h: proto.h },
    solution: { answer: [] }, // validated server-side by degree+connectivity check
  };
}

function todayUTC(): string {
  return new Date().toISOString().slice(0, 10);
}

function addDays(date: string, n: number): string {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

async function seed() {
  const today = todayUTC();

  for (let i = 0; i < 30; i++) {
    const playDate = addDays(today, i);
    const { data, solution } = convertPuzzle(PROTO[i % PROTO.length]);

    const { error } = await supabase
      .from("puzzles")
      .upsert({ game: "bridges", play_date: playDate, difficulty: "medium", data, solution },
               { onConflict: "game,play_date" });

    if (error) {
      console.error(`Failed to seed bridges ${playDate}:`, error.message);
    } else {
      console.log(`✓ Seeded bridges for ${playDate}`);
    }
  }
}

seed();
