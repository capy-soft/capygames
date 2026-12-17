import { NextResponse } from 'next/server';

import { customerFor, hasLiveSubscription, syncCustomer } from '@/server/billing';
import { getStripe, type Plan, PLANS, priceIdFor, siteOrigin } from '@/server/stripe';
import { getViewer } from '@/server/viewer';

// POST { plan: "monthly" | "yearly" } → { url } of a Stripe Checkout page.
export async function POST(request: Request) {
  const { plan } = (await request.json().catch(() => ({}))) as { plan?: string };
  if (!plan || !(plan in PLANS))
    return NextResponse.json({ error: 'Unknown plan' }, { status: 400 });

  const viewer = await getViewer();
  if (!viewer.user)
    return NextResponse.json({ error: 'Sign in first', signIn: true }, { status: 401 });
  if (viewer.tier === 'premium')
    return NextResponse.json({ error: 'Already Premium' }, { status: 409 });

  const price = priceIdFor(plan as Plan);
  if (!price) return NextResponse.json({ error: "Checkout isn't set up yet" }, { status: 503 });

  try {
    const origin = siteOrigin(request);
    const customer = await customerFor(viewer.user.id, viewer.user.email);
    // Our row can lag Stripe (a webhook still on its way, or one that failed).
    // Ask Stripe directly so a second checkout can't start a second subscription.
    if (await hasLiveSubscription(customer)) {
      await syncCustomer(customer);
      return NextResponse.json({ error: 'Already Premium' }, { status: 409 });
    }
    // Checkout Studio settings, so the page matches the configuration in the
    // Stripe dashboard. Phone numbers aren't collected: Premium doesn't need one.
    const session = await getStripe().checkout.sessions.create({
      ui_mode: 'hosted_page',
      integration_identifier: 'hosted_web_0001',
      origin_context: 'web',
      mode: 'subscription',
      customer,
      client_reference_id: viewer.user.id,
      line_items: [{ price, quantity: 1 }],
      metadata: { plan },
      subscription_data: { metadata: { user_id: viewer.user.id } },
      allow_promotion_codes: true,
      billing_address_collection: 'auto',
      payment_method_collection: 'always',
      submit_type: 'auto',
      automatic_tax: { enabled: false },
      success_url: `${origin}/premium?checkout=success`,
      cancel_url: `${origin}/premium?checkout=cancel`,
    });
    return NextResponse.json({ url: session.url });
  } catch (e) {
    console.error('[stripe/checkout]', e);
    return NextResponse.json(
      { error: "Couldn't start checkout. Please try again." },
      { status: 500 },
    );
  }
}
