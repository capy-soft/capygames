import { cache } from "react";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

/**
 * Access tiers
 *   guest   — not signed in: today's puzzles only, progress in localStorage
 *   free    — signed in: today's puzzles, saved streaks/times, personal history
 *   premium — active subscription: everything above + every past puzzle (archive)
 */
export type Tier = "guest" | "free" | "premium";

export interface Subscription {
  status: string;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
}

export interface Viewer {
  supabase: SupabaseClient;
  user: User | null;
  username: string | null;
  tier: Tier;
  subscription: Subscription | null;
}

const PREMIUM_STATUSES = new Set(["active", "trialing", "past_due"]);

export function isPremiumSub(sub: Subscription | null): boolean {
  if (!sub || !PREMIUM_STATUSES.has(sub.status)) return false;
  return !sub.current_period_end || new Date(sub.current_period_end).getTime() > Date.now();
}

/** The current request's user and tier. Cached per request. */
export const getViewer = cache(async (): Promise<Viewer> => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, username: null, tier: "guest", subscription: null };

  const [{ data: profile }, { data: sub, error: subErr }] = await Promise.all([
    supabase.from("profiles").select("username").eq("id", user.id).maybeSingle(),
    supabase
      .from("subscriptions")
      .select("status, current_period_end, cancel_at_period_end")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);
  if (subErr && subErr.code !== "PGRST116") console.error("[viewer] subscription lookup failed:", subErr.message);

  const subscription = (sub as Subscription | null) ?? null;
  return {
    supabase,
    user,
    username: (profile?.username as string | undefined) ?? null,
    tier: isPremiumSub(subscription) ? "premium" : "free",
    subscription,
  };
});

export function canPlayDate(tier: Tier, date: string, today: string): boolean {
  if (date > today) return false;
  return date === today || tier === "premium";
}
