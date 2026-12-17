'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import styles from '@/components/content.module.css';
import { trackEvent } from '@/lib/analytics';

import own from './premium.module.css';

const PLANS = [
  { id: 'yearly', name: 'Yearly', price: '$24', per: '/ year', note: 'Save 33%' },
  { id: 'monthly', name: 'Monthly', price: '$2.99', per: '/ month', note: 'Cancel anytime' },
] as const;

export function PlanButtons({ signedIn }: { signedIn: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function choose(plan: string) {
    trackEvent('checkout_started', { plan, signedIn });
    if (!signedIn) {
      router.push(`/signup?next=${encodeURIComponent('/premium')}`);
      return;
    }
    setBusy(plan);
    setError(null);
    try {
      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan }),
      });
      const data = (await res.json()) as { url?: string; error?: string; signIn?: boolean };
      if (data.signIn) {
        router.push('/login?next=/premium');
        return;
      }
      if (!res.ok || !data.url) throw new Error(data.error ?? "Couldn't start checkout.");
      window.location.assign(data.url);
    } catch (e) {
      setError((e as Error).message);
      setBusy(null);
    }
  }

  return (
    <>
      <div className={own.planGrid}>
        {PLANS.map((p) => (
          <div key={p.id} className={`${own.plan}${p.id === 'yearly' ? ` ${own.planBest}` : ''}`}>
            {p.id === 'yearly' && <span className={own.best}>Best value</span>}
            <div className={own.planName}>{p.name}</div>
            <div className={own.price}>
              {p.price}
              <span>{p.per}</span>
            </div>
            <div className={own.note}>{p.note}</div>
            <button
              className={styles.btn}
              onClick={() => choose(p.id)}
              disabled={busy !== null}
              style={{ width: '100%' }}
            >
              {busy === p.id
                ? 'Opening checkout…'
                : signedIn
                  ? `Choose ${p.name.toLowerCase()}`
                  : 'Sign up to continue'}
            </button>
          </div>
        ))}
      </div>
      {error && (
        <p role="alert" className={own.error}>
          {error}
        </p>
      )}
    </>
  );
}
