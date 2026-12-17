/**
 * Daily puzzle catalog.
 *
 * Each game has a small set of hand-checked base puzzles. `puzzleFor(game, date)`
 * picks one deterministically from the date and applies a symmetry that keeps
 * the puzzle valid and uniquely solvable (digit relabelling, row/column swaps,
 * flips, transposes), so players see variety without new puzzles being authored.
 *
 * Used by scripts/seed.ts and the /api/cron/puzzles top-up job.
 */

import type { SupabaseClient } from '@supabase/supabase-js';

import { at } from '@/lib/at';
import type { Database, Json } from '@/lib/supabase/database.types';

export const GAME_IDS = ['nonogram', 'nonomini', 'sudoku', 'bridges', 'kakuro'] as const;
export type GameId = (typeof GAME_IDS)[number];

export interface PuzzleRow {
  game: GameId;
  play_date: string;
  difficulty: string;
  data: NonNullable<Json>;
  solution: NonNullable<Json>;
}

// ---------- deterministic randomness ----------

function dayIndex(date: string): number {
  return Math.floor(new Date(date + 'T00:00:00Z').getTime() / 86400000);
}

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(arr: T[], rand: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const swap = at(a, i);
    a[i] = at(a, j);
    a[j] = swap;
  }
  return a;
}

function hashGame(game: string): number {
  let h = 2166136261;
  for (let i = 0; i < game.length; i++) h = Math.imul(h ^ game.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function addDays(date: string, n: number): string {
  const d = new Date(date + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// ---------- Sudoku ----------

const SUDOKU_BASE = [
  {
    clues: '530070000600195000098000060800060003400803001700020006060000280000419005000080079',
    answer: '534678912672195348198342567859761423426853791713924856961537284287419635345286179',
  },
];

function sudokuFor(date: string, rand: () => number): PuzzleRow {
  const base = at(SUDOKU_BASE, dayIndex(date) % SUDOKU_BASE.length);
  const digits = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rand);
  const bands = shuffle([0, 1, 2], rand);
  const stacks = shuffle([0, 1, 2], rand);
  const rowOrder = bands.flatMap((b) => shuffle([0, 1, 2], rand).map((r) => b * 3 + r));
  const colOrder = stacks.flatMap((s) => shuffle([0, 1, 2], rand).map((c) => s * 3 + c));
  const transpose = rand() < 0.5;

  const map = (src: string) => {
    let out = '';
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        let sr = at(rowOrder, r);
        let sc = at(colOrder, c);
        if (transpose) [sr, sc] = [sc, sr];
        const v = Number(src[sr * 9 + sc]);
        out += v === 0 ? '0' : String(at(digits, v - 1));
      }
    }
    return out;
  };

  return {
    game: 'sudoku',
    play_date: date,
    difficulty: 'medium',
    data: { clues: map(base.clues) },
    solution: { answer: map(base.answer) },
  };
}

// ---------- Nonogram / Nonomini ----------

function clueOf(line: number[]): number[] {
  const r: number[] = [];
  let c = 0;
  for (const v of line) {
    if (v) c++;
    else if (c) {
      r.push(c);
      c = 0;
    }
  }
  if (c) r.push(c);
  return r.length ? r : [0];
}

function processNono(g: string[]) {
  const N = g.length;
  const sol2d = g.map((row) => Array.from(row, (ch) => (ch === '#' ? 1 : 0)));
  const rows = sol2d.map((row) => clueOf(row));
  const cols = Array.from({ length: N }, (_, x) => clueOf(sol2d.map((r) => at(r, x))));
  return { data: { clues: { rows, cols } }, solution: { answer: sol2d.flat().join('') } };
}

const mirror = (g: string[]) => g.map((row) => Array.from(row).reverse().join(''));

const NONO_FULL = [
  [
    '.##....##.',
    '####..####',
    '##########',
    '##########',
    '##########',
    '.########.',
    '..######..',
    '...####...',
    '....##....',
    '..........',
  ],
  [
    '..........',
    '..#....#..',
    '...#..#...',
    '..######..',
    '.##.##.##.',
    '##########',
    '#.######.#',
    '#.#....#.#',
    '..#.##.#..',
    '..........',
  ],
  [
    '...####...',
    '.########.',
    '##########',
    '##.####.##',
    '##########',
    '.########.',
    '...####...',
    '...####...',
    '..######..',
    '..........',
  ],
  [
    '....#.....',
    '....##....',
    '....#.#...',
    '....#..#..',
    '....#...#.',
    '..........',
    '.########.',
    '..######..',
    '..........',
    '..........',
  ],
];

const NONO_MINI = [
  ['.#.#.', '#####', '#####', '.###.', '..#..'],
  ['..#..', '.###.', '#####', '.###.', '..#..'],
  ['..#..', '..#..', '#####', '..#..', '..#..'],
  ['..#..', '.###.', '#.#.#', '..#..', '..#..'],
  ['....#', '...#.', '#.#..', '##...', '.#...'],
];

function nonoFor(game: 'nonogram' | 'nonomini', date: string, rand: () => number): PuzzleRow {
  const set = game === 'nonogram' ? NONO_FULL : NONO_MINI;
  const base = at(set, dayIndex(date) % set.length);
  const g = rand() < 0.5 ? mirror(base) : base;
  const { data, solution } = processNono(g);
  return {
    game,
    play_date: date,
    difficulty: game === 'nonogram' ? 'medium' : 'easy',
    data,
    solution,
  };
}

// ---------- Kakuro ----------

type Triple = [number, number, number];

// { across: [row, col, sum][], down: [row, col, sum][], sol: [row, col, val][] }
const KAKURO_BASE: { across: Triple[]; down: Triple[]; sol: Triple[] }[] = [
  {
    across: [
      [1, 0, 4],
      [2, 0, 22],
      [3, 1, 20],
      [4, 2, 8],
    ],
    down: [
      [0, 1, 10],
      [0, 2, 19],
      [1, 3, 10],
      [2, 4, 15],
    ],
    sol: [
      [1, 1, 1],
      [1, 2, 3],
      [2, 1, 9],
      [2, 2, 7],
      [2, 3, 6],
      [3, 2, 9],
      [3, 3, 3],
      [3, 4, 8],
      [4, 3, 1],
      [4, 4, 7],
    ],
  },
  {
    across: [
      [1, 0, 10],
      [2, 0, 16],
      [3, 1, 14],
      [4, 2, 6],
    ],
    down: [
      [0, 1, 6],
      [0, 2, 22],
      [1, 3, 7],
      [2, 4, 11],
    ],
    sol: [
      [1, 1, 1],
      [1, 2, 9],
      [2, 1, 5],
      [2, 2, 7],
      [2, 3, 4],
      [3, 2, 6],
      [3, 3, 1],
      [3, 4, 7],
      [4, 3, 2],
      [4, 4, 4],
    ],
  },
  {
    across: [
      [1, 0, 13],
      [2, 0, 14],
      [3, 1, 7],
      [4, 2, 4],
    ],
    down: [
      [0, 1, 13],
      [0, 2, 7],
      [1, 3, 14],
      [2, 4, 4],
    ],
    sol: [
      [1, 1, 9],
      [1, 2, 4],
      [2, 1, 4],
      [2, 2, 1],
      [2, 3, 9],
      [3, 2, 2],
      [3, 3, 4],
      [3, 4, 1],
      [4, 3, 1],
      [4, 4, 3],
    ],
  },
  {
    across: [
      [1, 0, 11],
      [2, 0, 12],
      [3, 1, 18],
      [4, 2, 8],
    ],
    down: [
      [0, 1, 7],
      [0, 2, 9],
      [1, 3, 20],
      [2, 4, 13],
    ],
    sol: [
      [1, 1, 6],
      [1, 2, 5],
      [2, 1, 1],
      [2, 2, 3],
      [2, 3, 8],
      [3, 2, 1],
      [3, 3, 9],
      [3, 4, 8],
      [4, 3, 3],
      [4, 4, 5],
    ],
  },
  {
    across: [
      [1, 0, 4],
      [2, 0, 13],
      [3, 1, 23],
      [4, 2, 14],
    ],
    down: [
      [0, 1, 3],
      [0, 2, 20],
      [1, 3, 16],
      [2, 4, 15],
    ],
    sol: [
      [1, 1, 1],
      [1, 2, 3],
      [2, 1, 2],
      [2, 2, 8],
      [2, 3, 3],
      [3, 2, 9],
      [3, 3, 8],
      [3, 4, 6],
      [4, 3, 5],
      [4, 4, 9],
    ],
  },
  {
    across: [
      [1, 0, 16],
      [2, 0, 17],
      [3, 1, 7],
      [4, 2, 10],
    ],
    down: [
      [0, 1, 15],
      [0, 2, 10],
      [1, 3, 12],
      [2, 4, 13],
    ],
    sol: [
      [1, 1, 9],
      [1, 2, 7],
      [2, 1, 6],
      [2, 2, 2],
      [2, 3, 9],
      [3, 2, 1],
      [3, 3, 2],
      [3, 4, 4],
      [4, 3, 1],
      [4, 4, 9],
    ],
  },
];

const KAKURO_ENTRIES = ['1,1', '1,2', '2,1', '2,2', '2,3', '3,2', '3,3', '3,4', '4,3', '4,4'];

type KCellOut = null | { down?: number; across?: number } | { value: null };

function kakuroFor(date: string, rand: () => number): PuzzleRow {
  const base = at(KAKURO_BASE, dayIndex(date) % KAKURO_BASE.length);
  // Transposing swaps across and down runs; the staircase shape is symmetric about the diagonal.
  const t = rand() < 0.5;
  const pos = (r: number, c: number) => (t ? `${c},${r}` : `${r},${c}`);
  const N = 5;
  const aClue: Record<string, number> = {};
  const dClue: Record<string, number> = {};
  base.across.forEach(([r, c, s]) => {
    (t ? dClue : aClue)[pos(r, c)] = s;
  });
  base.down.forEach(([r, c, s]) => {
    (t ? aClue : dClue)[pos(r, c)] = s;
  });
  const solMap: Record<string, number> = {};
  base.sol.forEach(([r, c, v]) => {
    solMap[pos(r, c)] = v;
  });
  const entries = new Set(
    KAKURO_ENTRIES.map((k) => {
      const [r = 0, c = 0] = k.split(',').map(Number);
      return pos(r, c);
    }),
  );

  const cells: KCellOut[][] = [];
  const answer: (number | null)[][] = [];
  for (let r = 0; r < N; r++) {
    const rowCells: KCellOut[] = [];
    const rowAnswer: (number | null)[] = [];
    for (let c = 0; c < N; c++) {
      const k = `${r},${c}`;
      if (entries.has(k)) {
        rowCells.push({ value: null });
        rowAnswer.push(solMap[k] ?? null);
      } else {
        const cell: { down?: number; across?: number } = {};
        if (dClue[k] !== undefined) cell.down = dClue[k];
        if (aClue[k] !== undefined) cell.across = aClue[k];
        rowCells.push(Object.keys(cell).length ? cell : null);
        rowAnswer.push(null);
      }
    }
    cells.push(rowCells);
    answer.push(rowAnswer);
  }
  return {
    game: 'kakuro',
    play_date: date,
    difficulty: 'easy',
    data: { cells },
    solution: { answer },
  };
}

// ---------- Bridges ----------

// isl entries are [row, col, required_bridges]
// { w, h, isl: [row, col, count][] }
const BRIDGES_BASE: { w: number; h: number; isl: Triple[] }[] = [
  {
    w: 7,
    h: 7,
    isl: [
      [1, 3, 6],
      [4, 3, 6],
      [1, 5, 2],
      [6, 3, 3],
      [4, 0, 3],
      [6, 0, 1],
      [4, 5, 1],
      [2, 0, 2],
      [1, 0, 2],
    ],
  },
  {
    w: 7,
    h: 7,
    isl: [
      [4, 6, 3],
      [4, 2, 3],
      [0, 2, 3],
      [4, 0, 3],
      [6, 0, 1],
      [2, 0, 2],
      [6, 6, 1],
      [0, 0, 2],
      [0, 6, 1],
      [0, 4, 1],
    ],
  },
  {
    w: 8,
    h: 7,
    isl: [
      [6, 2, 3],
      [6, 6, 2],
      [2, 2, 6],
      [2, 0, 3],
      [0, 2, 3],
      [4, 6, 4],
      [2, 6, 4],
      [6, 0, 2],
      [4, 2, 1],
      [0, 5, 1],
      [0, 0, 1],
    ],
  },
  {
    w: 7,
    h: 7,
    isl: [
      [5, 6, 3],
      [3, 6, 5],
      [5, 3, 4],
      [3, 3, 5],
      [3, 1, 2],
      [5, 0, 2],
      [0, 1, 1],
      [0, 3, 1],
      [0, 6, 1],
    ],
  },
  {
    w: 8,
    h: 8,
    isl: [
      [0, 3, 4],
      [0, 1, 3],
      [3, 3, 4],
      [3, 5, 4],
      [5, 5, 2],
      [5, 3, 2],
      [3, 7, 1],
      [0, 7, 1],
      [2, 1, 2],
      [5, 1, 1],
      [3, 1, 1],
      [1, 5, 1],
    ],
  },
  {
    w: 7,
    h: 8,
    isl: [
      [0, 6, 2],
      [4, 6, 5],
      [4, 3, 2],
      [7, 6, 3],
      [4, 0, 5],
      [7, 2, 3],
      [6, 0, 4],
      [0, 0, 2],
      [6, 3, 2],
      [7, 0, 2],
    ],
  },
];

function bridgesFor(date: string, rand: () => number): PuzzleRow {
  const base = at(BRIDGES_BASE, dayIndex(date) % BRIDGES_BASE.length);
  const flipX = rand() < 0.5;
  const flipY = rand() < 0.5;
  const transpose = rand() < 0.5;
  let w = base.w;
  let h = base.h;
  const islands = base.isl.map(([row, col, count], id) => {
    let x = flipX ? base.w - 1 - col : col;
    let y = flipY ? base.h - 1 - row : row;
    if (transpose) [x, y] = [y, x];
    return { id, x, y, count };
  });
  if (transpose) [w, h] = [h, w];
  return {
    game: 'bridges',
    play_date: date,
    difficulty: 'medium',
    data: { islands, w, h },
    solution: { answer: [] }, // validated server-side by degree + connectivity
  };
}

// ---------- public API ----------

export function puzzleFor(game: GameId, date: string): PuzzleRow {
  const rand = rng(dayIndex(date) * 7919 + hashGame(game));
  switch (game) {
    case 'sudoku':
      return sudokuFor(date, rand);
    case 'nonogram':
    case 'nonomini':
      return nonoFor(game, date, rand);
    case 'kakuro':
      return kakuroFor(date, rand);
    case 'bridges':
      return bridgesFor(date, rand);
  }
}

/**
 * Insert any missing puzzles from `from` for `days` days. Never overwrites an
 * existing row, so a puzzle someone has already played is never changed.
 */
export async function ensurePuzzles(
  service: SupabaseClient<Database>,
  from: string,
  days: number,
): Promise<{ inserted: number; checked: number }> {
  const to = addDays(from, days - 1);
  const { data: existing, error } = await service
    .from('puzzles')
    .select('game, play_date')
    .gte('play_date', from)
    .lte('play_date', to);
  if (error) throw new Error(`Reading puzzles failed: ${error.message}`);

  const have = new Set(existing.map((p) => `${p.game}|${p.play_date}`));
  const rows: PuzzleRow[] = [];
  for (let i = 0; i < days; i++) {
    const date = addDays(from, i);
    for (const game of GAME_IDS) {
      if (!have.has(`${game}|${date}`)) rows.push(puzzleFor(game, date));
    }
  }
  if (rows.length) {
    const { error: insErr } = await service
      .from('puzzles')
      .upsert(rows, { onConflict: 'game,play_date', ignoreDuplicates: true });
    if (insErr) throw new Error(`Inserting puzzles failed: ${insErr.message}`);
  }
  return { inserted: rows.length, checked: days * GAME_IDS.length };
}
