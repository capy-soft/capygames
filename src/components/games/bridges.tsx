'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { at } from '@/lib/at';
import { fmt } from '@/lib/daily';
import { bBuildCrossSets, bCandidates, bDeg, bWin, type Island } from '@/lib/games/bridges';
import { cn } from '@/lib/utils';

import styles from './bridges.module.css';

const CELL = 60; // SVG user-unit cell size

interface Props {
  puzzleId: number;
  islands: Island[];
  w: number;
  h: number;
  /** The puzzle time to show (the play page owns the clock). */
  seconds: number;
  initialSolved?: boolean;
  onSolve?: (assisted: boolean, submission: { a: number; b: number; count: number }[]) => void;
}

export function Bridges({
  puzzleId,
  islands,
  w,
  h,
  seconds,
  initialSolved = false,
  onSolve,
}: Props) {
  const BOARD_KEY = `cg_board_br_${puzzleId}`;

  // Derived from islands (stable per puzzle)
  const edges = useMemo(() => bCandidates(islands, w, h), [islands, w, h]);
  const crossSets = useMemo(() => bBuildCrossSets(edges, islands), [edges, islands]);
  const edgeMap = useMemo(() => {
    const m = new Map<string, number>();
    edges.forEach((e, i) => {
      const [a, b] = e[0] < e[1] ? [e[0], e[1]] : [e[1], e[0]];
      m.set(`${a}-${b}`, i);
    });
    return m;
  }, [edges]);

  // Bridge counts indexed by edge position
  const [counts, setCounts] = useState<number[]>(() => {
    const initEdges = bCandidates(islands, w, h);
    const def = initEdges.map(() => 0);
    if (typeof window === 'undefined') return def;
    try {
      const stored = localStorage.getItem(`cg_board_br_${puzzleId}`);
      if (stored) {
        const parsed = JSON.parse(stored) as number[];
        if (Array.isArray(parsed) && parsed.length === initEdges.length) return parsed;
      }
    } catch {}
    return def;
  });

  const [history, setHistory] = useState<number[][]>([]);
  const [solved, setSolved] = useState(initialSolved);
  const [preview, setPreview] = useState<{ from: number; x: number; y: number } | null>(null);

  const solvedRef = useRef(initialSolved);
  const dragFromRef = useRef(-1);
  const svgRef = useRef<SVGSVGElement>(null);

  // Save to localStorage while unsolved
  useEffect(() => {
    if (!solvedRef.current) {
      try {
        localStorage.setItem(BOARD_KEY, JSON.stringify(counts));
      } catch {}
    }
  }, [counts, BOARD_KEY]);

  const deg = useMemo(() => bDeg(islands, edges, counts), [islands, edges, counts]);

  function center(id: number): [number, number] {
    const island = at(islands, id);
    return [island.x * CELL + CELL / 2, island.y * CELL + CELL / 2];
  }

  function clientToSvg(clientX: number, clientY: number): [number, number] {
    const svg = svgRef.current;
    if (!svg) return [0, 0];
    const rect = svg.getBoundingClientRect();
    return [
      ((clientX - rect.left) / rect.width) * w * CELL,
      ((clientY - rect.top) / rect.height) * h * CELL,
    ];
  }

  function nearIsland(svgX: number, svgY: number): number {
    let best = -1,
      bestDist = Infinity;
    islands.forEach((p) => {
      const [cx, cy] = center(p.id);
      const d = Math.hypot(svgX - cx, svgY - cy);
      if (d < bestDist) {
        bestDist = d;
        best = p.id;
      }
    });
    return bestDist < CELL * 0.55 ? best : -1;
  }

  function edgeBetween(a: number, b: number): number {
    const [lo, hi] = a < b ? [a, b] : [b, a];
    return edgeMap.get(`${lo}-${hi}`) ?? -1;
  }

  function applyToggle(from: number, to: number, prevCounts: number[]): number[] | null {
    const idx = edgeBetween(from, to);
    if (idx < 0) return null;
    const next = (at(prevCounts, idx) + 1) % 3;
    if (next > 0 && at(crossSets, idx).some((j) => at(prevCounts, j) > 0)) return null; // would cross
    const newCounts = [...prevCounts];
    newCounts[idx] = next;
    return newCounts;
  }

  function handleDown(e: React.PointerEvent<SVGSVGElement>) {
    if (solvedRef.current) return;
    const [sx, sy] = clientToSvg(e.clientX, e.clientY);
    const i = nearIsland(sx, sy);
    if (i < 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragFromRef.current = i;
    setPreview({ from: i, x: sx, y: sy });
  }

  function handleMove(e: React.PointerEvent<SVGSVGElement>) {
    if (dragFromRef.current < 0) return;
    const [sx, sy] = clientToSvg(e.clientX, e.clientY);
    setPreview({ from: dragFromRef.current, x: sx, y: sy });
  }

  const handleUp = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      const from = dragFromRef.current;
      dragFromRef.current = -1;
      setPreview(null);
      if (from < 0 || solvedRef.current) return;
      const [sx, sy] = clientToSvg(e.clientX, e.clientY);
      const to = nearIsland(sx, sy);
      if (to < 0 || to === from) return;

      setCounts((prev) => {
        const newCounts = applyToggle(from, to, prev);
        if (!newCounts) return prev;
        setHistory((h) => [...h.slice(-39), prev]);
        if (bWin(islands, edges, newCounts)) {
          solvedRef.current = true;
          setSolved(true);
          const bridges = edges
            .map((edge, i) => ({ a: edge[0], b: edge[1], count: at(newCounts, i) }))
            .filter((b) => b.count > 0);
          onSolve?.(false, bridges);
        }
        return newCounts;
      });
    },
    // The helpers it calls are plain functions of these same values.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [islands, edges, crossSets, edgeMap, onSolve],
  );

  function handleCancel() {
    dragFromRef.current = -1;
    setPreview(null);
  }

  const undo = useCallback(() => {
    const prev = history.at(-1);
    if (solvedRef.current || !prev) return;
    setHistory((h) => h.slice(0, -1));
    setCounts(prev);
  }, [history]);

  function reset() {
    if (solvedRef.current || !counts.some((c) => c > 0)) return;
    setHistory((h) => [...h.slice(-39), counts]);
    setCounts(edges.map(() => 0));
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.board}>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${w * CELL} ${h * CELL}`}
          className={styles.svg}
          onPointerDown={handleDown}
          onPointerMove={handleMove}
          onPointerUp={handleUp}
          onPointerCancel={handleCancel}
        >
          {/* Bridges */}
          {edges.map((e, i) => {
            if (!counts[i]) return null;
            const [x1, y1] = center(e[0]);
            const [x2, y2] = center(e[1]);
            if (counts[i] === 1) {
              return <line key={i} className={styles.bridge} x1={x1} y1={y1} x2={x2} y2={y2} />;
            }
            const horiz = y1 === y2;
            const off = 4.5;
            const [ox, oy] = horiz ? [0, off] : [off, 0];
            return (
              <g key={i}>
                <line
                  className={styles.bridge}
                  x1={x1 - ox}
                  y1={y1 - oy}
                  x2={x2 - ox}
                  y2={y2 - oy}
                />
                <line
                  className={styles.bridge}
                  x1={x1 + ox}
                  y1={y1 + oy}
                  x2={x2 + ox}
                  y2={y2 + oy}
                />
              </g>
            );
          })}

          {/* Drag preview */}
          {preview &&
            (() => {
              const [cx, cy] = center(preview.from);
              return (
                <line
                  className={styles.bridgePreview}
                  x1={cx}
                  y1={cy}
                  x2={preview.x}
                  y2={preview.y}
                />
              );
            })()}

          {/* Islands */}
          {islands.map((isl) => {
            const [cx, cy] = center(isl.id);
            const d = at(deg, isl.id);
            const done = d === isl.count;
            const over = d > isl.count;
            return (
              <g key={isl.id}>
                <circle
                  className={cn(styles.isle, done ? styles.isleDone : over && styles.isleOver)}
                  cx={cx}
                  cy={cy}
                  r={CELL * 0.35}
                />
                <text
                  className={cn(
                    styles.islabel,
                    done ? styles.islabelDone : over && styles.islabelOver,
                  )}
                  x={cx}
                  y={cy}
                  fontSize={CELL * 0.32}
                >
                  {isl.count}
                </text>
                <circle className={styles.hit} cx={cx} cy={cy} r={CELL * 0.46} />
              </g>
            );
          })}
        </svg>
      </div>

      <div className={styles.toolbar}>
        <button className={styles.toolBtn} onClick={undo} disabled={solved || !history.length}>
          Undo
        </button>
        <button
          className={styles.toolBtn}
          onClick={reset}
          disabled={solved || !counts.some((c) => c > 0)}
        >
          Reset
        </button>
      </div>

      {solved && (
        <div className={styles.winBanner}>
          <strong>Puzzle solved!</strong>
          {fmt(seconds)}
        </div>
      )}
    </div>
  );
}
