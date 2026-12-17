// A puzzle's play_date is a calendar day. Each player gets the puzzle for their
// own local date (see lib/today.ts), so "today" moves at their midnight, not
// UTC's. Puzzle generation and the cron still count in UTC days.

export const TZ_COOKIE = 'cg_tz';

export function todayUTC(now = new Date()): string {
  return now.toISOString().slice(0, 10); // "YYYY-MM-DD"
}

/** The calendar date in an IANA time zone, or null if the zone is unknown. */
export function dateInZone(timeZone: string, now = new Date()): string | null {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now);
  } catch {
    return null;
  }
}

/** The browser's own calendar date. */
export function localToday(now = new Date()): string {
  return dateInZone(Intl.DateTimeFormat().resolvedOptions().timeZone, now) ?? todayUTC(now);
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** True when it is currently `date` somewhere on Earth (UTC−12 to UTC+14). */
export function isTodaySomewhere(date: string, now = new Date()): boolean {
  const start = Date.parse(`${date}T00:00:00Z`);
  if (Number.isNaN(start)) return false;
  const t = now.getTime();
  return t >= start - 14 * 3_600_000 && t < start + 36 * 3_600_000;
}

// Launch dates per game — used to compute "Daily #N"
const LAUNCH_DATES: Record<string, string> = {
  sudoku: '2025-01-01',
  nonogram: '2025-01-01',
  nonomini: '2025-01-01',
  bridges: '2025-01-01',
  kakuro: '2025-01-01',
};

export function dailyNumber(game: string, playDate: string): number {
  const launch = LAUNCH_DATES[game] ?? '2025-01-01';
  const msPerDay = 86400000;
  const diff = new Date(playDate).getTime() - new Date(launch).getTime();
  return Math.floor(diff / msPerDay) + 1;
}

export function fmt(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
