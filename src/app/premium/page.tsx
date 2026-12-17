import type { Metadata } from 'next';
import Link from 'next/link';

import styles from '@/components/content.module.css';
import { SiteHeader } from '@/components/site-header';
import { TrackOnMount } from '@/components/track-on-mount';
import { safeNext } from '@/lib/auth/safe-next';
import { createMetadata } from '@/lib/metadata';
import { getViewer } from '@/server/viewer';

import { PlanButtons } from './plan-buttons';
import own from './premium.module.css';

export const metadata: Metadata = createMetadata({
  title: 'Premium',
  description:
    'Capygames Premium: play every past daily Nonogram, Sudoku, Kakuro and Bridges puzzle in the archive.',
  path: '/premium',
});

export default async function PremiumPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const viewer = await getViewer();
  const from = safeNext(sp.from, '/archive');
  const sub = viewer.subscription;

  return (
    <main className={styles.main}>
      <SiteHeader viewer={viewer} />
      <TrackOnMount
        event="upgrade_viewed"
        props={{ tier: viewer.tier, from: sp.from ?? 'direct' }}
      />
      <p className={styles.eyebrow}>Premium</p>
      <h1 className={styles.h1}>Go Premium</h1>
      <p className={styles.lede}>Play any past puzzle. Practice more, get faster.</p>

      {sp.checkout === 'success' && (
        <p className={own.banner} role="status">
          {viewer.tier === 'premium'
            ? "You're Premium. The archive is open."
            : 'Payment received. Premium will be active in a few seconds.'}{' '}
          <Link href={from}>Archive →</Link>
        </p>
      )}
      {sp.checkout === 'cancel' && (
        <p className={own.bannerMuted} role="status">
          Checkout cancelled.
        </p>
      )}
      {sp.billing === 'error' && (
        <p className={own.bannerMuted} role="alert">
          Couldn&apos;t open billing. Try again.
        </p>
      )}

      <div className={own.plans}>
        {viewer.tier === 'premium' ? (
          <div className={styles.card} style={{ textAlign: 'center' }}>
            <p style={{ marginBottom: 12 }}>
              You&apos;re Premium
              {sub?.current_period_end
                ? ` — ${sub.cancel_at_period_end ? 'ends' : 'renews'} ${sub.current_period_end.slice(0, 10)}`
                : ''}
              .
            </p>
            <a href="/account/billing" className={`${styles.btn} ${styles.btnGhost}`}>
              Manage subscription
            </a>
          </div>
        ) : (
          <PlanButtons signedIn={viewer.tier !== 'guest'} />
        )}
      </div>

      <p className={styles.muted} style={{ marginTop: 16, textAlign: 'center' }}>
        Cancel anytime. Payments by Stripe.
      </p>
    </main>
  );
}
