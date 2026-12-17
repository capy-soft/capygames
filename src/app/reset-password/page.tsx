'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { AuthCard } from '@/components/auth/auth-card';
import { trackEvent } from '@/lib/analytics';
import { createClient } from '@/lib/supabase/client';

import styles from '../auth.module.css';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const { error: err } = await createClient().auth.updateUser({ password });
    setLoading(false);
    if (err) {
      setError(
        err.code === 'no_authorization' || err.message.includes('session')
          ? 'This reset link has expired. Request a new one from the sign-in page.'
          : err.message,
      );
      return;
    }
    trackEvent('password_reset_completed');
    router.push('/');
    router.refresh();
  }

  return (
    <AuthCard title="Choose a new password">
      <form onSubmit={handleSubmit} className={styles.form}>
        <label className={styles.label}>
          New password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={styles.input}
            required
            minLength={6}
            autoComplete="new-password"
          />
        </label>
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        <button type="submit" className={styles.btn} disabled={loading}>
          {loading ? 'Saving…' : 'Save password'}
        </button>
      </form>
    </AuthCard>
  );
}
