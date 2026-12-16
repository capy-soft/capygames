export interface Island {
  id: number;
  x: number;   // column
  y: number;   // row
  count: number; // required total bridges
}

// Compute all valid candidate edges (pairs of islands with straight line-of-sight,
// scanning only right and down so each pair appears once)
export function bCandidates(
  islands: Island[],
  w: number,
  h: number
): [number, number][] {
  const at: Record<string, number> = {};
  islands.forEach((p) => { at[`${p.y},${p.x}`] = p.id; });
  const edges: [number, number][] = [];
  islands.forEach((p, i) => {
    [[0, 1], [1, 0]].forEach(([dr, dc]) => {
      for (let d = 1; d < Math.max(w, h); d++) {
        const r = p.y + dr * d, c = p.x + dc * d;
        if (r < 0 || r >= h || c < 0 || c >= w) break;
        const j = at[`${r},${c}`];
        if (j !== undefined) { edges.push([i, j]); break; }
      }
    });
  });
  return edges;
}

function edgeCrosses(
  e1: [number, number],
  e2: [number, number],
  islands: Island[]
): boolean {
  const horiz = (e: [number, number]) => islands[e[0]].y === islands[e[1]].y;
  if (horiz(e1) === horiz(e2)) return false;
  const h = horiz(e1) ? e1 : e2;
  const v = horiz(e1) ? e2 : e1;
  const hr = islands[h[0]].y;
  const hc1 = Math.min(islands[h[0]].x, islands[h[1]].x);
  const hc2 = Math.max(islands[h[0]].x, islands[h[1]].x);
  const vc = islands[v[0]].x;
  const vr1 = Math.min(islands[v[0]].y, islands[v[1]].y);
  const vr2 = Math.max(islands[v[0]].y, islands[v[1]].y);
  return hc1 < vc && vc < hc2 && vr1 < hr && hr < vr2;
}

// For each edge, list the indices of edges it would cross
export function bBuildCrossSets(
  edges: [number, number][],
  islands: Island[]
): number[][] {
  return edges.map((e1, i) =>
    edges.reduce<number[]>((acc, e2, j) => {
      if (i !== j && edgeCrosses(e1, e2, islands)) acc.push(j);
      return acc;
    }, [])
  );
}

// Current bridge count at each island
export function bDeg(
  islands: Island[],
  edges: [number, number][],
  counts: number[]
): number[] {
  const deg = islands.map(() => 0);
  edges.forEach((e, i) => { deg[e[0]] += counts[i]; deg[e[1]] += counts[i]; });
  return deg;
}

// All degrees satisfied and all islands reachable from island 0
export function bWin(
  islands: Island[],
  edges: [number, number][],
  counts: number[]
): boolean {
  const deg = bDeg(islands, edges, counts);
  for (let i = 0; i < islands.length; i++) {
    if (deg[i] !== islands[i].count) return false;
  }
  const adj: number[][] = islands.map(() => []);
  edges.forEach((e, i) => {
    if (counts[i] > 0) { adj[e[0]].push(e[1]); adj[e[1]].push(e[0]); }
  });
  const seen = new Set([0]);
  const stack = [0];
  while (stack.length) {
    const x = stack.pop()!;
    adj[x].forEach((y) => { if (!seen.has(y)) { seen.add(y); stack.push(y); } });
  }
  return seen.size === islands.length;
}

// Server-side validation — re-derives edges from puzzle data, then checks degree + connectivity
export function checkWin(
  submission: { a: number; b: number; count: number }[],
  islands: Island[]
): boolean {
  if (!Array.isArray(submission)) return false;
  const deg = islands.map(() => 0);
  for (const b of submission) {
    if (b.count !== 1 && b.count !== 2) return false;
    if (b.a === b.b || b.a < 0 || b.b < 0 || b.a >= islands.length || b.b >= islands.length) return false;
    deg[b.a] += b.count;
    deg[b.b] += b.count;
  }
  for (let i = 0; i < islands.length; i++) {
    if (deg[i] !== islands[i].count) return false;
  }
  const adj: number[][] = islands.map(() => []);
  submission.forEach(({ a, b }) => { adj[a].push(b); adj[b].push(a); });
  const seen = new Set([0]);
  const stack = [0];
  while (stack.length) {
    const x = stack.pop()!;
    adj[x].forEach((y) => { if (!seen.has(y)) { seen.add(y); stack.push(y); } });
  }
  return seen.size === islands.length;
}
