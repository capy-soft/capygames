'use client';

import { useEffect, useSyncExternalStore } from 'react';

import {
  EMPTY,
  hasStarted,
  parse,
  pause,
  restore,
  resume,
  shownSeconds,
  tick,
  type TimerState,
} from '@/lib/timer';

// One timer per puzzle, kept in localStorage so it survives reloads and tab
// close. Everything that shows a time on the play page reads this one value.

const TICK_MS = 250;
const storageKey = (puzzleId: number) => `cg_timer_${puzzleId}`;

const states = new Map<number, TimerState>();
const listeners = new Map<number, Set<() => void>>();
const intervals = new Map<number, ReturnType<typeof setInterval>>();

function read(puzzleId: number): TimerState {
  let s = states.get(puzzleId);
  if (!s) {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(storageKey(puzzleId));
    } catch {}
    s = restore(parse(saved));
    states.set(puzzleId, s);
  }
  return s;
}

function write(puzzleId: number, next: TimerState) {
  if (next === read(puzzleId)) return;
  states.set(puzzleId, next);
  try {
    localStorage.setItem(storageKey(puzzleId), JSON.stringify(next));
  } catch {}
  listeners.get(puzzleId)?.forEach((l) => l());
}

function subscribe(puzzleId: number, listener: () => void) {
  const set = listeners.get(puzzleId) ?? new Set();
  set.add(listener);
  listeners.set(puzzleId, set);
  return () => listeners.get(puzzleId)?.delete(listener);
}

function setRunning(puzzleId: number, running: boolean) {
  const now = Date.now();
  if (running) {
    write(puzzleId, resume(read(puzzleId), now));
    if (!intervals.has(puzzleId)) {
      intervals.set(
        puzzleId,
        setInterval(() => write(puzzleId, tick(read(puzzleId), Date.now())), TICK_MS),
      );
    }
  } else {
    clearInterval(intervals.get(puzzleId));
    intervals.delete(puzzleId);
    write(puzzleId, pause(read(puzzleId), now));
  }
}

/** Stop the clock for good (the puzzle is solved) and return the time. */
export function stopTimer(puzzleId: number): number {
  setRunning(puzzleId, false);
  return shownSeconds(read(puzzleId));
}

/** Start a fresh timer from an older saved elapsed time (pre-timer storage). */
export function seedTimer(puzzleId: number, elapsedMs: number) {
  if (hasStarted(read(puzzleId))) return;
  write(puzzleId, { ...EMPTY, accumulatedMs: Math.max(0, elapsedMs) });
}

export function timerStarted(puzzleId: number): boolean {
  return hasStarted(read(puzzleId));
}

function subscribeVisibility(listener: () => void) {
  document.addEventListener('visibilitychange', listener);
  return () => document.removeEventListener('visibilitychange', listener);
}

/**
 * The puzzle's active time in seconds. The clock runs only while `running`
 * is true and the tab is visible.
 */
export function usePuzzleTimer(
  puzzleId: number,
  running: boolean,
): { seconds: number; started: boolean } {
  const state = useSyncExternalStore(
    (l) => subscribe(puzzleId, l),
    () => read(puzzleId),
    () => EMPTY,
  );
  const visible = useSyncExternalStore(
    subscribeVisibility,
    () => document.visibilityState === 'visible',
    () => true,
  );
  const active = running && visible;

  useEffect(() => {
    setRunning(puzzleId, active);
    return () => setRunning(puzzleId, false);
  }, [puzzleId, active]);

  return { seconds: shownSeconds(state), started: hasStarted(state) };
}
