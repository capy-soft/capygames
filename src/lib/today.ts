import { cookies, headers } from 'next/headers';

import { dateInZone, todayUTC, TZ_COOKIE } from '@/lib/daily';

/**
 * The viewer's local date: from the time zone their browser reported
 * (TimeZoneSync sets the cookie), else Vercel's IP-based guess, else UTC.
 * Whatever the source, the result is a date that is "today" somewhere.
 */
export async function getToday(): Promise<string> {
  const fromCookie = (await cookies()).get(TZ_COOKIE)?.value;
  const fromIp = (await headers()).get('x-vercel-ip-timezone');
  for (const tz of [fromCookie && decodeURIComponent(fromCookie), fromIp]) {
    const date = tz ? dateInZone(tz) : null;
    if (date) return date;
  }
  return todayUTC();
}
