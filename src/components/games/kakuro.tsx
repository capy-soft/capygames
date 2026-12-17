'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { NumberPad } from '@/components/number-pad';
import { at } from '@/lib/at';
import { fmt } from '@/lib/daily';
import {
  buildRunIndex,
  deriveRuns,
  isAnswer,
  isKBad,
  isKComplete,
  type KCell,
} from '@/lib/games/kakuro';
import { cn } from '@/lib/utils';

import styles from './kakuro.module.css';

interface Props {
  puzzleId: number;
  cells: KCell[][];
  /** The puzzle time to show (the play page owns the clock). */
  seconds: number;
  initialSolved?: boolean;
  solvedAnswer?: string | null; // JSON-stringified (number | null)[][]
  onSolve?: (assisted: boolean, submission: (number | null)[][]) => void;
}

export function Kakuro({
  puzzleId,
  cells,
  seconds,
  initialSolved = false,
  solvedAnswer,
  onSolve,
}: Props) {
  const N = cells.length;
  const BOARD_KEY = `cg_board_k_${puzzleId}`;

  const { across: aRuns, down: dRuns } = useMemo(() => deriveRuns(cells), [cells]);
  const aRunOf = useMemo(() => buildRunIndex(aRuns), [aRuns]);
  const dRunOf = useMemo(() => buildRunIndex(dRuns), [dRuns]);

  const [vals, setVals] = useState<(number | null)[][]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem(BOARD_KEY);
        if (stored) {
          const parsed = JSON.parse(stored) as (number | null)[][];
          if (
            Array.isArray(parsed) &&
            parsed.length === N &&
            parsed.every((r) => Array.isArray(r) && r.length === N) &&
            parsed.some((r) => r.some((v) => v !== null))
          )
            return parsed;
        }
      } catch {}
    }
    if (initialSolved && solvedAnswer) {
      try {
        const board = JSON.parse(solvedAnswer) as (number | null)[][];
        if (Array.isArray(board) && board.length === N) return board;
      } catch {}
    }
    return Array.from({ length: N }, () => Array(N).fill(null) as (number | null)[]);
  });

  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [history, setHistory] = useState<(number | null)[][][]>([]);
  const [solved, setSolved] = useState(initialSolved);

  const solvedRef = useRef(initialSolved);
  const gridRef = useRef<HTMLDivElement>(null);
  const valsRef = useRef(vals);
  const selectedRef = useRef(selected);

  useEffect(() => {
    valsRef.current = vals;
  }, [vals]);
  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);

  // Save board while unsolved
  useEffect(() => {
    if (!solvedRef.current) {
      try {
        localStorage.setItem(BOARD_KEY, JSON.stringify(vals));
      } catch {}
    }
  }, [vals, BOARD_KEY]);

  // Peers: all cells in the same run(s) as the selected cell
  const selectedPeers = useMemo(() => {
    const peers = new Set<string>();
    if (!selected) return peers;
    const key = `${selected[0]},${selected[1]}`;
    aRunOf.get(key)?.cells.forEach(([r, c]) => peers.add(`${r},${c}`));
    dRunOf.get(key)?.cells.forEach(([r, c]) => peers.add(`${r},${c}`));
    return peers;
  }, [selected, aRunOf, dRunOf]);

  const enter = useCallback(
    (n: number) => {
      if (solvedRef.current || !selectedRef.current) return;
      const [r, c] = selectedRef.current;
      const prev = valsRef.current;
      setHistory((h) => [...h.slice(-39), prev.map((row) => [...row])]);
      const next = prev.map((row) => [...row]);
      const row = at(next, r);
      row[c] = row[c] === n ? null : n;
      setVals(next);
      if (isKComplete(aRuns, dRuns, next, aRunOf, dRunOf)) {
        solvedRef.current = true;
        setSolved(true);
        onSolve?.(false, next);
      }
    },
    [aRuns, dRuns, aRunOf, dRunOf, onSolve],
  );

  const erase = useCallback(() => {
    if (solvedRef.current || !selectedRef.current) return;
    const [r, c] = selectedRef.current;
    const prev = valsRef.current;
    if (at(at(prev, r), c) === null) return;
    setHistory((h) => [...h.slice(-39), prev.map((row) => [...row])]);
    const next = prev.map((row) => [...row]);
    at(next, r)[c] = null;
    setVals(next);
  }, []);

  const undo = useCallback(() => {
    const prev = history.at(-1);
    if (solvedRef.current || !prev) return;
    setHistory((h) => h.slice(0, -1));
    setVals(prev);
  }, [history]);

  // Navigate to adjacent answer cell
  const navigate = useCallback(
    (dr: number, dc: number) => {
      const cur = selectedRef.current;
      if (!cur) {
        for (let r = 0; r < N; r++)
          for (let c = 0; c < N; c++)
            if (isAnswer(at(at(cells, r), c))) {
              setSelected([r, c]);
              return;
            }
        return;
      }
      let [r, c] = cur;
      for (;;) {
        r += dr;
        c += dc;
        if (r < 0 || r >= N || c < 0 || c >= N) return;
        if (isAnswer(at(at(cells, r), c))) {
          setSelected([r, c]);
          return;
        }
      }
    },
    [cells, N],
  );

  // Arrow keys move the selection; when the board has focus, focus follows it,
  // so the focus ring and the cell that takes the next digit never disagree.
  useEffect(() => {
    const grid = gridRef.current;
    if (!selected || !grid?.contains(document.activeElement)) return;
    const button = grid.querySelector<HTMLButtonElement>(
      `[data-cell="${selected[0]}-${selected[1]}"]`,
    );
    if (button && button !== document.activeElement) button.focus();
  }, [selected]);

  // The board is one Tab stop: the selected cell, or the first answer cell.
  const tabStop = useMemo(() => {
    if (selected) return selected;
    for (let r = 0; r < N; r++)
      for (let c = 0; c < N; c++) if (isAnswer(at(at(cells, r), c))) return [r, c] as const;
    return null;
  }, [selected, cells, N]);

  // Stable refs so keyboard handler doesn't re-register on every state change
  const enterRef = useRef(enter);
  const eraseRef = useRef(erase);
  const navigateRef = useRef(navigate);
  useEffect(() => {
    enterRef.current = enter;
  }, [enter]);
  useEffect(() => {
    eraseRef.current = erase;
  }, [erase]);
  useEffect(() => {
    navigateRef.current = navigate;
  }, [navigate]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key >= '1' && e.key <= '9') {
        e.preventDefault();
        enterRef.current(+e.key);
      } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
        e.preventDefault();
        eraseRef.current();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        navigateRef.current(0, 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        navigateRef.current(0, -1);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        navigateRef.current(1, 0);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        navigateRef.current(-1, 0);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className={styles.wrap}>
      <div className={styles.board}>
        <div
          ref={gridRef}
          role="grid"
          aria-label="Kakuro board"
          className={styles.grid}
          style={{ '--cols': N } as React.CSSProperties}
        >
          {cells.map((row, r) => (
            <div key={r} role="row" className={styles.row}>
              {row.map((cell, c) => {
                const key = `${r},${c}`;
                const idx = r * N + c;

                if (cell === null) {
                  return (
                    <div
                      key={idx}
                      role="gridcell"
                      aria-label="Blocked"
                      className={`${styles.cell} ${styles.black}`}
                    />
                  );
                }

                if (isAnswer(cell)) {
                  const v = vals[r]?.[c] ?? null;
                  const isSel = selected?.[0] === r && selected[1] === c;
                  const isPeer = selectedPeers.has(key) && !isSel;
                  const isBadCell = v !== null && isKBad(aRunOf, dRunOf, vals, r, c);
                  return (
                    <button
                      key={idx}
                      type="button"
                      role="gridcell"
                      aria-selected={isSel}
                      data-cell={`${r}-${c}`}
                      tabIndex={tabStop?.[0] === r && tabStop[1] === c ? 0 : -1}
                      aria-label={`Row ${r + 1}, column ${c + 1}${v === null ? ', empty' : `, ${v}`}`}
                      className={cn(
                        styles.cell,
                        styles.answer,
                        isSel && styles.sel,
                        isPeer && styles.peer,
                        isBadCell && styles.bad,
                      )}
                      onClick={() => {
                        if (!solvedRef.current) setSelected([r, c]);
                      }}
                      onFocus={() => {
                        if (!solvedRef.current) setSelected([r, c]);
                      }}
                    >
                      {v ?? ''}
                    </button>
                  );
                }

                // Clue cell
                const clue = cell;
                return (
                  <div
                    key={idx}
                    role="gridcell"
                    aria-label={[
                      'Clue',
                      clue.down !== undefined ? `down ${clue.down}` : '',
                      clue.across !== undefined ? `across ${clue.across}` : '',
                    ]
                      .filter(Boolean)
                      .join(', ')}
                    className={`${styles.cell} ${styles.clue}`}
                  >
                    <svg
                      aria-hidden="true"
                      className={styles.slash}
                      viewBox="0 0 10 10"
                      preserveAspectRatio="none"
                    >
                      <line
                        x1="0.5"
                        y1="0"
                        x2="10"
                        y2="9.5"
                        stroke="currentColor"
                        strokeOpacity="0.45"
                        strokeWidth="0.7"
                      />
                    </svg>
                    {clue.down !== undefined && (
                      <span aria-hidden="true" className={styles.downNum}>
                        {clue.down}
                      </span>
                    )}
                    {clue.across !== undefined && (
                      <span aria-hidden="true" className={styles.acrossNum}>
                        {clue.across}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <NumberPad onDigit={enter} disabled={solved} />

      <div className={styles.toolbar}>
        <button className={styles.toolBtn} onClick={erase} disabled={solved || !selected}>
          Erase
        </button>
        <button className={styles.toolBtn} onClick={undo} disabled={solved || !history.length}>
          Undo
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
