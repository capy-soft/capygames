import type { SupabaseClient, User } from '@supabase/supabase-js';

import type { Database } from '@/lib/supabase/database.types';

/**
 * Access tiers
 *   guest   — not signed in: today's puzzles only, progress in localStorage
 *   free    — signed in: today's puzzles, saved streaks/times, personal history
 *   premium — active subscription: everything above + every past puzzle (archive)
 */
export type Tier = 'guest' | 'free' | 'premium';

export interface Subscription {
  status: string;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
}

export interface Viewer {
  supabase: SupabaseClient<Database>;
  user: User | null;
  username: string | null;
  tier: Tier;
  subscription: Subscription | null;
}

const PREMIUM_STATUSES = new Set(['active', 'trialing', 'past_due']);

export function isPremiumSub(sub: Subscription | null): boolean {
  if (!sub || !PREMIUM_STATUSES.has(sub.status)) return false;
  return !sub.current_period_end || new Date(sub.current_period_end).getTime() > Date.now();
}

export function canPlayDate(tier: Tier, date: string, today: string): boolean {
  if (date > today) return false;
  return date === today || tier === 'premium';
}
