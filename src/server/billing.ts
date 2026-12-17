import type Stripe from 'stripe';

import { isLive, pickSubscription } from '@/lib/subscription';
import { getStripe } from '@/server/stripe';
import { createServiceClient } from '@/server/supabase-service';

/** The Stripe customer for a user, created (and remembered) on first use. */
export async function customerFor(userId: string, email: string | undefined): Promise<string> {
  const service = createServiceClient();
  const { data: row } = await service
    .from('subscriptions')
    .select('stripe_customer_id')
    .eq('user_id', userId)
    .maybeSingle();
  if (row?.stripe_customer_id) return row.stripe_customer_id;

  const customer = await getStripe().customers.create(
    { email, metadata: { user_id: userId } },
    { idempotencyKey: `customer-${userId}` },
  );
  const { error } = await service
    .from('subscriptions')
    .upsert(
      { user_id: userId, stripe_customer_id: customer.id, updated_at: new Date().toISOString() },
      { onConflict: 'user_id' },
    );
  if (error) throw new Error(`Saving Stripe customer failed: ${error.message}`);
  return customer.id;
}

async function customerSubscriptions(customerId: string): Promise<Stripe.Subscription[]> {
  const subs: Stripe.Subscription[] = [];
  for await (const sub of getStripe().subscriptions.list({
    customer: customerId,
    status: 'all',
    limit: 100,
  })) {
    subs.push(sub);
  }
  return subs;
}

/** Whose customer this is: our own record first, then the metadata Checkout or an admin set. */
async function userForCustomer(
  customerId: string,
  subs: Stripe.Subscription[],
): Promise<string | null> {
  const service = createServiceClient();
  const { data } = await service
    .from('subscriptions')
    .select('user_id')
    .eq('stripe_customer_id', customerId)
    .maybeSingle();
  if (data?.user_id) return data.user_id;

  const fromSub = subs.map((s) => s.metadata.user_id).find(Boolean);
  if (fromSub) return fromSub;

  const customer = await getStripe().customers.retrieve(customerId);
  if (customer.deleted) return null;
  const userId = customer.metadata.user_id;
  // Stripe metadata values are strings; an empty one means unset.
  if (!userId) return null;
  return userId;
}

/**
 * Rebuild a customer's row from everything Stripe has for them right now, so
 * the result doesn't depend on which webhook arrived first or whether the
 * customer has more than one subscription. Null when the customer can't be
 * matched to a user.
 */
export async function syncCustomer(
  customerId: string,
): Promise<{ userId: string; liveCount: number } | null> {
  const subs = await customerSubscriptions(customerId);
  const userId = await userForCustomer(customerId, subs);
  if (!userId) {
    console.error('[billing] no user for Stripe customer', customerId);
    return null;
  }

  const sub = pickSubscription(subs);
  const item = sub?.items.data[0];
  const periodEnd = item?.current_period_end ?? null;
  const { error } = await createServiceClient()
    .from('subscriptions')
    .upsert(
      {
        user_id: userId,
        stripe_customer_id: customerId,
        stripe_subscription_id: sub?.id ?? null,
        status: sub?.status ?? 'inactive',
        price_id: item?.price.id ?? null,
        current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
        cancel_at_period_end: sub ? sub.cancel_at_period_end || sub.cancel_at != null : false,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' },
    );
  if (error) throw new Error(`Saving subscription failed: ${error.message}`);

  const liveCount = subs.filter((s) => isLive(s.status)).length;
  if (liveCount > 1) {
    // Two checkouts completed at once and Stripe is billing both: refund one by hand.
    console.error('[billing] customer has more than one live subscription', customerId, liveCount);
  }
  return { userId, liveCount };
}

/** True when Stripe is already billing this customer. */
export async function hasLiveSubscription(customerId: string): Promise<boolean> {
  const subs = await customerSubscriptions(customerId);
  return subs.some((s) => isLive(s.status));
}
