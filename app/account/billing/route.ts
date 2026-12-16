import { NextResponse } from "next/server";
import { getViewer } from "@/lib/viewer";
import { getStripe, siteOrigin } from "@/lib/stripe";

// GET /account/billing → Stripe Customer Portal (manage, cancel, update card).
export async function GET(request: Request) {
  const origin = siteOrigin(request);
  const viewer = await getViewer();
  if (!viewer.user) return NextResponse.redirect(`${origin}/login?next=/account/billing`);

  const { data } = await viewer.supabase
    .from("subscriptions")
    .select("stripe_customer_id")
    .eq("user_id", viewer.user.id)
    .maybeSingle();
  if (!data?.stripe_customer_id) return NextResponse.redirect(`${origin}/premium`);

  try {
    const session = await getStripe().billingPortal.sessions.create({
      customer: data.stripe_customer_id as string,
      return_url: `${origin}/premium`,
    });
    return NextResponse.redirect(session.url);
  } catch (e) {
    console.error("[account/billing]", e);
    return NextResponse.redirect(`${origin}/premium?billing=error`);
  }
}
