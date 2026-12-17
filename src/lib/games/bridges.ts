import { at } from '@/lib/at';

export interface Island {
  id: number;
  x: number; // column
  y: number; // row
  count: number; // required total bridges
}

const DIRECTIONS = [
  [0, 1],
  [1, 0],
] as const;

// Compute all valid candidate edges (pairs of islands with straight line-of-sight,
// scanning only right and down so each pair appears once)
export function bCandidates(islands: Island[], w: number, h: number): [number, number][] {
  const byCell: Record<string, number> = {};
  islands.forEach((p) => {
    byCell[`${p.y},${p.x}`] = p.id;
  });
  const edges: [number, number][] = [];
  islands.forEach((p, i) => {
    DIRECTIONS.forEach(([dr, dc]) => {
      for (let d = 1; d < Math.max(w, h); d++) {
        const r = p.y + dr * d,
          c = p.x + dc * d;
        if (r < 0 || r >= h || c < 0 || c >= w) break;
        const j = byCell[`${r},${c}`];
        if (j !== undefined) {
          edges.push([i, j]);
          break;
        }
      }
    });
  });
  return edges;
}

function edgeCrosses(e1: [number, number], e2: [number, number], islands: Island[]): boolean {
  const isle = (i: number) => at(islands, i);
  const horiz = (e: [number, number]) => isle(e[0]).y === isle(e[1]).y;
  if (horiz(e1) === horiz(e2)) return false;
  const h = horiz(e1) ? e1 : e2;
  const v = horiz(e1) ? e2 : e1;
  const hr = isle(h[0]).y;
  const hc1 = Math.min(isle(h[0]).x, isle(h[1]).x);
  const hc2 = Math.max(isle(h[0]).x, isle(h[1]).x);
  const vc = isle(v[0]).x;
  const vr1 = Math.min(isle(v[0]).y, isle(v[1]).y);
  const vr2 = Math.max(isle(v[0]).y, isle(v[1]).y);
  return hc1 < vc && vc < hc2 && vr1 < hr && hr < vr2;
}

// For each edge, list the indices of edges it would cross
export function bBuildCrossSets(edges: [number, number][], islands: Island[]): number[][] {
  return edges.map((e1, i) =>
    edges.reduce<number[]>((acc, e2, j) => {
      if (i !== j && edgeCrosses(e1, e2, islands)) acc.push(j);
      return acc;
    }, []),
  );
}

// Current bridge count at each island
export function bDeg(islands: Island[], edges: [number, number][], counts: number[]): number[] {
  const deg = islands.map(() => 0);
  edges.forEach(([a, b], i) => {
    const n = at(counts, i);
    deg[a] = at(deg, a) + n;
    deg[b] = at(deg, b) + n;
  });
  return deg;
}

// All degrees satisfied and all islands reachable from island 0
export function bWin(islands: Island[], edges: [number, number][], counts: number[]): boolean {
  const deg = bDeg(islands, edges, counts);
  if (islands.some((island, i) => deg[i] !== island.count)) return false;
  const links = edges.filter((_, i) => at(counts, i) > 0);
  return connected(islands.length, links);
}

/** Whether every island is reachable from island 0 over the given links. */
function connected(size: number, links: readonly (readonly [number, number])[]): boolean {
  const adj: number[][] = Array.from({ length: size }, () => []);
  for (const [a, b] of links) {
    at(adj, a).push(b);
    at(adj, b).push(a);
  }
  const seen = new Set([0]);
  const stack = [0];
  for (let x = stack.pop(); x !== undefined; x = stack.pop()) {
    for (const y of at(adj, x)) {
      if (!seen.has(y)) {
        seen.add(y);
        stack.push(y);
      }
    }
  }
  return seen.size === size;
}

// Server-side validation — re-derives edges from puzzle data, then checks degree + connectivity
export function checkWin(
  submission: { a: number; b: number; count: number }[],
  islands: Island[],
): boolean {
  if (!Array.isArray(submission)) return false;
  const deg = islands.map(() => 0);
  const inRange = (i: number) => Number.isInteger(i) && i >= 0 && i < islands.length;
  for (const b of submission) {
    if (b.count !== 1 && b.count !== 2) return false;
    if (b.a === b.b || !inRange(b.a) || !inRange(b.b)) return false;
    deg[b.a] = at(deg, b.a) + b.count;
    deg[b.b] = at(deg, b.b) + b.count;
  }
  if (islands.some((island, i) => deg[i] !== island.count)) return false;
  return connected(
    islands.length,
    submission.map(({ a, b }) => [a, b] as const),
  );
}
