import { addDays } from '@/lib/daily';

/**
 * stats.current_streak only changes when the player solves. A streak whose
 * last solve was before yesterday is already broken, so show 0.
 */
export function liveStreak(
  current: number | null | undefined,
  lastSolvedDate: string | null | undefined,
  today: string,
): number {
  if (!current || !lastSolvedDate) return 0;
  return lastSolvedDate >= addDays(today, -1) ? current : 0;
}
