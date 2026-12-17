import Stripe from 'stripe';

import { env } from '@/env';
import { serverEnv } from '@/env.server';

let client: Stripe | null = null;

/** Server-only Stripe client. Throws when STRIPE_SECRET_KEY is missing. */
export function getStripe(): Stripe {
  if (client) return client;
  const key = serverEnv.STRIPE_SECRET_KEY;
  if (!key) throw new Error('STRIPE_SECRET_KEY is not set');
  client = new Stripe(key);
  return client;
}

export const PLANS = {
  monthly: { label: '$2.99 / month', priceId: serverEnv.STRIPE_PRICE_MONTHLY },
  yearly: { label: '$24 / year', priceId: serverEnv.STRIPE_PRICE_YEARLY },
} as const;
export type Plan = keyof typeof PLANS;

export function priceIdFor(plan: Plan): string | undefined {
  return PLANS[plan].priceId;
}

/** Where Stripe sends people back to. Previews return to themselves, not to production. */
export function siteOrigin(request: Request): string {
  const own = new URL(request.url).origin;
  if (serverEnv.VERCEL_ENV === 'preview') return own;
  return env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') ?? own;
}
