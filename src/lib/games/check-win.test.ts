import { describe, expect, it } from 'vitest';

import { at } from '@/lib/at';
import { puzzleFor } from '@/lib/puzzles/catalog';

import { checkWin as bridgesCheckWin, type Island } from './bridges';
import { checkWin as kakuroCheckWin } from './kakuro';
import { checkWin as nonogramCheckWin } from './nonogram';
import { checkWin as sudokuCheckWin } from './sudoku';

const DATE = '2026-03-01';

function answerOf(game: 'sudoku' | 'nonogram'): string {
  return (puzzleFor(game, DATE).solution as { answer: string }).answer;
}

describe('sudoku checkWin', () => {
  const answer = answerOf('sudoku');
  const grid = Array.from(answer, Number);

  it('accepts the solution', () => {
    expect(sudokuCheckWin(grid, answer)).toBe(true);
  });

  it('rejects one wrong digit', () => {
    const wrong = [...grid];
    wrong[40] = (at(wrong, 40) % 9) + 1;
    expect(sudokuCheckWin(wrong, answer)).toBe(false);
  });

  it('rejects an incomplete grid', () => {
    expect(sudokuCheckWin(grid.slice(0, 80), answer)).toBe(false);
  });
});

describe('nonogram checkWin', () => {
  const answer = answerOf('nonogram');
  // 1 = filled, 2 = marked empty: marks count as empty.
  const grid = Array.from(answer, (c) => (c === '1' ? 1 : 2));

  it('accepts the solution, with empty cells marked or blank', () => {
    expect(nonogramCheckWin(grid, answer)).toBe(true);
    expect(nonogramCheckWin(Array.from(answer, Number), answer)).toBe(true);
  });

  it('rejects a missing filled cell', () => {
    const i = answer.indexOf('1');
    const wrong = [...grid];
    wrong[i] = 2;
    expect(nonogramCheckWin(wrong, answer)).toBe(false);
  });
});

describe('kakuro checkWin', () => {
  const { solution } = puzzleFor('kakuro', DATE);
  const answer = (solution as { answer: (number | null)[][] }).answer;

  it('accepts the solution', () => {
    expect(kakuroCheckWin(answer, answer)).toBe(true);
  });

  it('rejects a blank or wrong cell', () => {
    const r = answer.findIndex((row) => row.some((v) => v !== null));
    const c = at(answer, r).findIndex((v) => v !== null);
    const blank = answer.map((row) => [...row]);
    at(blank, r)[c] = null;
    expect(kakuroCheckWin(blank, answer)).toBe(false);

    const wrong = answer.map((row) => [...row]);
    at(wrong, r)[c] = (at(at(answer, r), c) ?? 0) === 9 ? 8 : 9;
    expect(kakuroCheckWin(wrong, answer)).toBe(false);
  });
});

describe('bridges checkWin', () => {
  // A ── B ══ C
  const islands: Island[] = [
    { id: 0, x: 0, y: 0, count: 1 },
    { id: 1, x: 2, y: 0, count: 3 },
    { id: 2, x: 4, y: 0, count: 2 },
  ];

  it('accepts bridges that meet every count and connect every island', () => {
    expect(
      bridgesCheckWin(
        [
          { a: 0, b: 1, count: 1 },
          { a: 1, b: 2, count: 2 },
        ],
        islands,
      ),
    ).toBe(true);
  });

  it('rejects wrong counts', () => {
    expect(
      bridgesCheckWin(
        [
          { a: 0, b: 1, count: 1 },
          { a: 1, b: 2, count: 1 },
        ],
        islands,
      ),
    ).toBe(false);
  });

  it('rejects bad bridge sizes and island indices', () => {
    expect(bridgesCheckWin([{ a: 0, b: 1, count: 3 }], islands)).toBe(false);
    expect(bridgesCheckWin([{ a: 0, b: 0, count: 1 }], islands)).toBe(false);
    expect(bridgesCheckWin([{ a: 0, b: 7, count: 1 }], islands)).toBe(false);
    expect(bridgesCheckWin([{ a: 0.5, b: 1, count: 1 }], islands)).toBe(false);
  });

  it('rejects islands that are not all connected', () => {
    const pairs: Island[] = [
      { id: 0, x: 0, y: 0, count: 1 },
      { id: 1, x: 2, y: 0, count: 1 },
      { id: 2, x: 0, y: 2, count: 1 },
      { id: 3, x: 2, y: 2, count: 1 },
    ];
    expect(
      bridgesCheckWin(
        [
          { a: 0, b: 1, count: 1 },
          { a: 2, b: 3, count: 1 },
        ],
        pairs,
      ),
    ).toBe(false);
  });
});
