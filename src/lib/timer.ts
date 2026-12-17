/**
 * A puzzle timer that counts only active time: it runs while the board is on
 * screen and the tab is visible, and stops at the solve.
 *
 * While running, `lastSeen` moves forward on every tick. If the page closes
 * without pausing (tab killed, crash), the restored timer stops at its last
 * tick instead of counting the time away.
 */
export interface TimerState {
  accumulatedMs: number;
  runningSince: number | null;
  lastSeen: number | null;
}

export const EMPTY: TimerState = { accumulatedMs: 0, runningSince: null, lastSeen: null };

/** Elapsed time as of the last tick (so rendering never reads the clock). */
export function shownMs(s: TimerState): number {
  if (s.runningSince == null) return s.accumulatedMs;
  return s.accumulatedMs + Math.max(0, (s.lastSeen ?? s.runningSince) - s.runningSince);
}

export function shownSeconds(s: TimerState): number {
  return Math.floor(shownMs(s) / 1000);
}

export function hasStarted(s: TimerState): boolean {
  return s.runningSince != null || s.accumulatedMs > 0;
}

export function resume(s: TimerState, now: number): TimerState {
  if (s.runningSince != null) return s;
  return { accumulatedMs: s.accumulatedMs, runningSince: now, lastSeen: now };
}

export function tick(s: TimerState, now: number): TimerState {
  if (s.runningSince == null) return s;
  return { ...s, lastSeen: Math.max(now, s.lastSeen ?? now) };
}

export function pause(s: TimerState, now: number): TimerState {
  if (s.runningSince == null) return s;
  return { accumulatedMs: shownMs(tick(s, now)), runningSince: null, lastSeen: now };
}

/** Restore a saved timer, paused. One left running stops at its last tick. */
export function restore(saved: TimerState | null): TimerState {
  if (!saved) return EMPTY;
  if (saved.runningSince == null) return saved;
  return { accumulatedMs: shownMs(saved), runningSince: null, lastSeen: saved.lastSeen };
}

export function parse(raw: string | null): TimerState | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<TimerState>;
    const num = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0;
    if (!num(v.accumulatedMs)) return null;
    return {
      accumulatedMs: v.accumulatedMs,
      runningSince: num(v.runningSince) ? v.runningSince : null,
      lastSeen: num(v.lastSeen) ? v.lastSeen : null,
    };
  } catch {
    return null;
  }
}
