import type Stripe from "stripe";
import { createServiceClient } from "@/lib/supabase/service";
import { getStripe } from "@/lib/stripe";

/** The Stripe customer for a user, created (and remembered) on first use. */
export async function customerFor(userId: string, email: string | undefined): Promise<string> {
  const service = createServiceClient();
  const { data: row } = await service
    .from("subscriptions")
    .select("stripe_customer_id")
    .eq("user_id", userId)
    .maybeSingle();
  if (row?.stripe_customer_id) return row.stripe_customer_id as string;

  const customer = await getStripe().customers.create(
    { email, metadata: { user_id: userId } },
    { idempotencyKey: `customer-${userId}` },
  );
  const { error } = await service
    .from("subscriptions")
    .upsert({ user_id: userId, stripe_customer_id: customer.id, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
  if (error) throw new Error(`Saving Stripe customer failed: ${error.message}`);
  return customer.id;
}

/** Mirror a Stripe subscription into our subscriptions table. Returns the user id. */
export async function syncSubscription(sub: Stripe.Subscription): Promise<string | null> {
  const service = createServiceClient();
  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;

  let userId: string | null = sub.metadata?.user_id ?? null;
  if (!userId) {
    const { data } = await service.from("subscriptions").select("user_id").eq("stripe_customer_id", customerId).maybeSingle();
    userId = (data?.user_id as string | undefined) ?? null;
  }
  if (!userId) {
    console.error("[billing] no user for Stripe customer", customerId);
    return null;
  }

  const item = sub.items.data[0];
  const periodEnd = item?.current_period_end ?? null;
  const { error } = await service.from("subscriptions").upsert(
    {
      user_id: userId,
      stripe_customer_id: customerId,
      stripe_subscription_id: sub.id,
      status: sub.status,
      price_id: item?.price?.id ?? null,
      current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
      cancel_at_period_end: sub.cancel_at_period_end || sub.cancel_at != null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
  if (error) throw new Error(`Saving subscription failed: ${error.message}`);
  return userId;
}
