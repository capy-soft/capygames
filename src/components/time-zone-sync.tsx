'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { localToday, TZ_COOKIE } from '@/lib/daily';

/**
 * Tells the server the browser's time zone, so "today" follows the player's
 * midnight. `today` is the date the server rendered with (its IP-based guess,
 * or UTC); the page re-renders only when the player's date differs. A refresh
 * otherwise would be wasted, and router.refresh() leaves a second copy of the
 * page's <title> and meta tags in <head>.
 */
export function TimeZoneSync({ today }: { today: string }) {
  const router = useRouter();

  useEffect(() => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!tz) return;
    const current = new RegExp(`(?:^|; )${TZ_COOKIE}=([^;]*)`).exec(document.cookie)?.[1];
    if (current && decodeURIComponent(current) === tz) return;
    document.cookie = `${TZ_COOKIE}=${encodeURIComponent(tz)}; Path=/; Max-Age=31536000; SameSite=Lax`;
    if (localToday() !== today) router.refresh();
  }, [router, today]);

  return null;
}
