/**
 * Seed Kakuro puzzles — run with: npx tsx scripts/seed-kakuro.ts
 * Seeds 30 days of puzzles starting from today, cycling through 6 unique grids.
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

// Prototype puzzles — all share the same 5×5 staircase shape,
// differing only in their clue values and solution.
// Format: { across: [row, col, sum][], down: [row, col, sum][], sol: [row, col, val][] }
const PROTO_PUZZLES = [
  { across: [[1,0,4],[2,0,22],[3,1,20],[4,2,8]],  down: [[0,1,10],[0,2,19],[1,3,10],[2,4,15]], sol: [[1,1,1],[1,2,3],[2,1,9],[2,2,7],[2,3,6],[3,2,9],[3,3,3],[3,4,8],[4,3,1],[4,4,7]] },
  { across: [[1,0,10],[2,0,16],[3,1,14],[4,2,6]],  down: [[0,1,6],[0,2,22],[1,3,7],[2,4,11]],  sol: [[1,1,1],[1,2,9],[2,1,5],[2,2,7],[2,3,4],[3,2,6],[3,3,1],[3,4,7],[4,3,2],[4,4,4]] },
  { across: [[1,0,13],[2,0,14],[3,1,7],[4,2,4]],   down: [[0,1,13],[0,2,7],[1,3,14],[2,4,4]],  sol: [[1,1,9],[1,2,4],[2,1,4],[2,2,1],[2,3,9],[3,2,2],[3,3,4],[3,4,1],[4,3,1],[4,4,3]] },
  { across: [[1,0,11],[2,0,12],[3,1,18],[4,2,8]],  down: [[0,1,7],[0,2,9],[1,3,20],[2,4,13]],  sol: [[1,1,6],[1,2,5],[2,1,1],[2,2,3],[2,3,8],[3,2,1],[3,3,9],[3,4,8],[4,3,3],[4,4,5]] },
  { across: [[1,0,4],[2,0,13],[3,1,23],[4,2,14]],  down: [[0,1,3],[0,2,20],[1,3,16],[2,4,15]], sol: [[1,1,1],[1,2,3],[2,1,2],[2,2,8],[2,3,3],[3,2,9],[3,3,8],[3,4,6],[4,3,5],[4,4,9]] },
  { across: [[1,0,16],[2,0,17],[3,1,7],[4,2,10]],  down: [[0,1,15],[0,2,10],[1,3,12],[2,4,13]], sol: [[1,1,9],[1,2,7],[2,1,6],[2,2,2],[2,3,9],[3,2,1],[3,3,2],[3,4,4],[4,3,1],[4,4,9]] },
];

// Fixed 5×5 staircase entry positions (same for all puzzles)
const ENTRIES = new Set([
  "1,1","1,2","2,1","2,2","2,3","3,2","3,3","3,4","4,3","4,4",
]);

type ProtoCell = null | { down?: number; across?: number } | { value: null };

function convertPuzzle(proto: typeof PROTO_PUZZLES[0]) {
  const N = 5;
  const aClue: Record<string, number> = {};
  const dClue: Record<string, number> = {};
  proto.across.forEach(([r, c, s]) => { aClue[`${r},${c}`] = s; });
  proto.down.forEach(([r, c, s]) => { dClue[`${r},${c}`] = s; });

  const solMap: Record<string, number> = {};
  proto.sol.forEach(([r, c, v]) => { solMap[`${r},${c}`] = v; });

  const cells: ProtoCell[][] = [];
  const answer: (number | null)[][] = [];

  for (let r = 0; r < N; r++) {
    const rowCells: ProtoCell[] = [];
    const rowAnswer: (number | null)[] = [];
    for (let c = 0; c < N; c++) {
      const k = `${r},${c}`;
      if (ENTRIES.has(k)) {
        rowCells.push({ value: null });
        rowAnswer.push(solMap[k] ?? null);
      } else {
        const ac = aClue[k];
        const dn = dClue[k];
        if (ac !== undefined || dn !== undefined) {
          const cell: { down?: number; across?: number } = {};
          if (dn !== undefined) cell.down = dn;
          if (ac !== undefined) cell.across = ac;
          rowCells.push(cell);
        } else {
          rowCells.push(null);
        }
        rowAnswer.push(null);
      }
    }
    cells.push(rowCells);
    answer.push(rowAnswer);
  }

  return { data: { cells }, solution: { answer } };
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
  const puzzles = [];

  for (let i = 0; i < 30; i++) {
    const playDate = addDays(today, i);
    const proto = PROTO_PUZZLES[i % PROTO_PUZZLES.length];
    const { data, solution } = convertPuzzle(proto);
    puzzles.push({
      game: "kakuro",
      play_date: playDate,
      difficulty: "easy",
      data,
      solution,
    });
  }

  for (const p of puzzles) {
    const { error } = await supabase
      .from("puzzles")
      .upsert(p, { onConflict: "game,play_date" });

    if (error) {
      console.error(`Failed to seed kakuro ${p.play_date}:`, error.message);
    } else {
      console.log(`✓ Seeded kakuro for ${p.play_date}`);
    }
  }
}

seed();
