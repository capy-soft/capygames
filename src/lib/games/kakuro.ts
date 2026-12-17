import { at } from '@/lib/at';

export interface KClueCell {
  down?: number;
  across?: number;
}
export interface KAnswerCell {
  value: number | null;
}
// null = black (blocked), KClueCell = dark cell with clue numbers, KAnswerCell = white cell to fill
export type KCell = null | KClueCell | KAnswerCell;

export interface KRun {
  sum: number;
  cells: [number, number][]; // [row, col]
}

export function isAnswer(cell: KCell): cell is KAnswerCell {
  return cell !== null && 'value' in cell;
}

export function deriveRuns(cells: KCell[][]): { across: KRun[]; down: KRun[] } {
  const rows = cells.length;
  const cols = cells[0]?.length ?? 0;
  const across: KRun[] = [];
  const down: KRun[] = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const row = at(cells, r);
      const clue = at(row, c);
      if (clue === null || isAnswer(clue)) continue;
      if (clue.across !== undefined) {
        const runCells: [number, number][] = [];
        let cc = c + 1;
        while (cc < cols && isAnswer(at(row, cc))) {
          runCells.push([r, cc]);
          cc++;
        }
        if (runCells.length) across.push({ sum: clue.across, cells: runCells });
      }
      if (clue.down !== undefined) {
        const runCells: [number, number][] = [];
        let rr = r + 1;
        while (rr < rows && isAnswer(at(at(cells, rr), c))) {
          runCells.push([rr, c]);
          rr++;
        }
        if (runCells.length) down.push({ sum: clue.down, cells: runCells });
      }
    }
  }
  return { across, down };
}

export function buildRunIndex(runs: KRun[]): Map<string, KRun> {
  const map = new Map<string, KRun>();
  for (const run of runs) {
    for (const [r, c] of run.cells) map.set(`${r},${c}`, run);
  }
  return map;
}

export function isKBad(
  aRunOf: Map<string, KRun>,
  dRunOf: Map<string, KRun>,
  vals: (number | null)[][],
  row: number,
  col: number,
): boolean {
  const v = vals[row]?.[col];
  if (!v) return false;
  const key = `${row},${col}`;
  for (const runMap of [aRunOf, dRunOf]) {
    const run = runMap.get(key);
    if (run?.cells.some(([r, c]) => `${r},${c}` !== key && vals[r]?.[c] === v)) return true;
  }
  return false;
}

export function isKComplete(
  aRuns: KRun[],
  dRuns: KRun[],
  vals: (number | null)[][],
  aRunOf: Map<string, KRun>,
  dRunOf: Map<string, KRun>,
): boolean {
  const allCells = new Set<string>([...aRunOf.keys(), ...dRunOf.keys()]);
  for (const key of allCells) {
    const [r = -1, c = -1] = key.split(',').map(Number);
    if (!vals[r]?.[c]) return false;
    if (isKBad(aRunOf, dRunOf, vals, r, c)) return false;
  }
  for (const run of [...aRuns, ...dRuns]) {
    const total = run.cells.reduce((s, [r, c]) => s + (vals[r]?.[c] ?? 0), 0);
    if (total !== run.sum) return false;
  }
  return true;
}

// Server-side validation: submitted values match known solution
export function checkWin(vals: (number | null)[][], solution: (number | null)[][]): boolean {
  for (let r = 0; r < solution.length; r++) {
    for (let c = 0; c < (solution[r]?.length ?? 0); c++) {
      const s = at(at(solution, r), c);
      if (s === null) continue;
      if ((vals[r]?.[c] ?? null) !== s) return false;
    }
  }
  return true;
}
