'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { AuthCard } from '@/components/auth/auth-card';
import { useUsernameCheck } from '@/components/auth/use-username-check';
import { trackEvent } from '@/lib/analytics';
import { migrateGuestProgress } from '@/lib/guest-progress';
import { createClient } from '@/lib/supabase/client';

import styles from '../../auth.module.css';

export function CompleteForm({ next }: { next: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { username, status, hint, onChange } = useUsernameCheck();

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status !== 'ok') {
      setError(hint);
      return;
    }
    setError(null);
    setLoading(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.replace('/login');
      return;
    }
    const { error: profileError } = await supabase
      .from('profiles')
      .insert({ id: user.id, username });
    if (profileError) {
      setError('That username is taken.');
      setLoading(false);
      return;
    }
    trackEvent('username_chosen');
    await migrateGuestProgress();
    router.push(next);
    router.refresh();
  }

  const hintClass =
    status === 'ok'
      ? ` ${styles.hintOk}`
      : status === 'taken' || status === 'invalid'
        ? ` ${styles.hintBad}`
        : '';

  return (
    <AuthCard title="Choose a username" sub="This is the name other players will see.">
      <form onSubmit={handleSubmit} className={styles.form}>
        <label className={styles.label}>
          Username
          <input
            type="text"
            value={username}
            onChange={(e) => onChange(e.target.value)}
            className={styles.input}
            required
            autoComplete="username"
            maxLength={20}
          />
        </label>
        {username.length > 0 && <p className={`${styles.hint}${hintClass}`}>{hint}</p>}
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        <button type="submit" className={styles.btn} disabled={loading || status !== 'ok'}>
          {loading ? 'Saving…' : 'Continue'}
        </button>
      </form>
    </AuthCard>
  );
}
