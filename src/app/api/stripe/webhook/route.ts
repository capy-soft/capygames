import { NextResponse } from 'next/server';
import type Stripe from 'stripe';

import { serverEnv } from '@/env.server';
import { trackServer } from '@/server/analytics';
import { syncCustomer } from '@/server/billing';
import { getStripe } from '@/server/stripe';

// Stripe → us. Subscribe the endpoint to: checkout.session.completed,
// customer.subscription.created, customer.subscription.updated,
// customer.subscription.deleted.
export async function POST(request: Request) {
  const secret = serverEnv.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get('stripe-signature');
  if (!secret || !signature) return NextResponse.json({ error: 'Not configured' }, { status: 400 });

  const stripe = getStripe();
  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(await request.text(), signature, secret);
  } catch (e) {
    console.error('[stripe/webhook] bad signature', (e as Error).message);
    return NextResponse.json({ error: 'Bad signature' }, { status: 400 });
  }

  // Every event only says "this customer changed": we then read the customer's
  // current subscriptions from Stripe, so out-of-order or retried events can't
  // leave an old status behind.
  const customerOf = (c: string | { id: string } | null): string | null =>
    typeof c === 'string' ? c : (c?.id ?? null);
  // Subscriptions always have a customer.
  const subscriptionCustomer = (c: string | { id: string }): string =>
    typeof c === 'string' ? c : c.id;

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        const customer = customerOf(session.customer);
        if (session.mode === 'subscription' && customer) {
          await syncCustomer(customer);
          await trackServer('subscription_activated', { plan: session.metadata?.plan ?? null });
        }
        break;
      }
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
        await syncCustomer(subscriptionCustomer(event.data.object.customer));
        break;
      case 'customer.subscription.deleted':
        await syncCustomer(subscriptionCustomer(event.data.object.customer));
        await trackServer('subscription_canceled');
        break;
      default:
        break;
    }
  } catch (e) {
    console.error('[stripe/webhook] handling failed', event.type, e);
    // 500 so Stripe retries
    return NextResponse.json({ error: 'Handler failed' }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
