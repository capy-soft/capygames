/**
 * Choosing which of a customer's Stripe subscriptions decides their access.
 * Pure, so it can be tested without Stripe.
 */

export interface SubLike {
  id: string;
  status: string;
  created: number;
}

// Higher wins. Anything not listed (canceled, incomplete_expired) is 0.
const RANK: Record<string, number> = {
  active: 4,
  trialing: 4,
  past_due: 3,
  unpaid: 2,
  incomplete: 1,
  paused: 1,
};

export const rankOf = (status: string): number => RANK[status] ?? 0;

/** Statuses that mean the customer is still being billed, so another checkout would charge them twice. */
export const isLive = (status: string): boolean => rankOf(status) >= 2;

/**
 * The subscription that decides the customer's status: the best status, and
 * the newest among equals. Null when the customer has none.
 */
export function pickSubscription<T extends SubLike>(subs: readonly T[]): T | null {
  let best: T | null = null;
  for (const s of subs) {
    if (
      !best ||
      rankOf(s.status) > rankOf(best.status) ||
      (rankOf(s.status) === rankOf(best.status) && s.created > best.created)
    ) {
      best = s;
    }
  }
  return best;
}
