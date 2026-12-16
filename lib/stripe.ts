import Stripe from "stripe";

let client: Stripe | null = null;

/** Server-only Stripe client. Throws when STRIPE_SECRET_KEY is missing. */
export function getStripe(): Stripe {
  if (client) return client;
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
  client = new Stripe(key);
  return client;
}

export const PLANS = {
  monthly: { label: "$2.99 / month", envVar: "STRIPE_PRICE_MONTHLY" },
  yearly: { label: "$24 / year", envVar: "STRIPE_PRICE_YEARLY" },
} as const;
export type Plan = keyof typeof PLANS;

export function priceIdFor(plan: Plan): string | undefined {
  return process.env[PLANS[plan].envVar];
}

/** Where Stripe sends people back to. Previews return to themselves, not to production. */
export function siteOrigin(request: Request): string {
  const own = new URL(request.url).origin;
  if (process.env.VERCEL_ENV === "preview") return own;
  return process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || own;
}
