'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { AuthCard, GoogleIcon } from '@/components/auth/auth-card';
import { useUsernameCheck } from '@/components/auth/use-username-check';
import { trackEvent } from '@/lib/analytics';
import { migrateGuestProgress } from '@/lib/guest-progress';
import { createClient } from '@/lib/supabase/client';

import styles from '../auth.module.css';

export function SignupForm({ next }: { next: string }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const { username, status, hint, onChange } = useUsernameCheck();

  const callback = () => `${location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === 'invalid' || status === 'taken') {
      setError(hint);
      return;
    }
    setError(null);
    setLoading(true);
    trackEvent('signup_submitted', { method: 'password' });
    const supabase = createClient();

    // The username rides along in user_metadata; the profile row is created
    // once the user has a session (now, or after confirming their email).
    const { data, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { username }, emailRedirectTo: callback() },
    });
    if (authError) {
      setError(
        authError.code === 'user_already_exists'
          ? 'That email already has an account. Sign in instead.'
          : authError.message,
      );
      setLoading(false);
      return;
    }

    if (!data.session) {
      // Email confirmation is on: nothing else to do until they click the link.
      trackEvent('signup_email_sent');
      setSentTo(email);
      setLoading(false);
      return;
    }

    const res = await fetch('/api/auth/ensure-profile', { method: 'POST' });
    const { needsUsername } = (await res.json()) as { needsUsername?: boolean };
    if (needsUsername) {
      router.push(`/signup/complete?next=${encodeURIComponent(next)}`);
      return;
    }
    await migrateGuestProgress();
    router.push(next);
    router.refresh();
  }

  async function resend() {
    if (!sentTo) return;
    setLoading(true);
    const { error: e } = await createClient().auth.resend({
      type: 'signup',
      email: sentTo,
      options: { emailRedirectTo: callback() },
    });
    setLoading(false);
    setError(e ? e.message : null);
  }

  async function handleGoogle() {
    trackEvent('oauth_started', { provider: 'google', from: 'signup' });
    await createClient().auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: callback() },
    });
  }

  if (sentTo) {
    return (
      <AuthCard title="Check your email">
        <p className={styles.notice} role="status">
          Confirmation link sent to <strong>{sentTo}</strong>.
        </p>
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        <p className={styles.footer}>
          Nothing yet?{' '}
          <button type="button" className={styles.linkBtn} onClick={resend} disabled={loading}>
            Resend
          </button>
        </p>
      </AuthCard>
    );
  }

  const hintClass =
    status === 'ok'
      ? ` ${styles.hintOk}`
      : status === 'taken' || status === 'invalid'
        ? ` ${styles.hintBad}`
        : '';

  return (
    <AuthCard title="Create an account" sub="Save your times. Build your streaks.">
      <form onSubmit={handleSubmit} className={styles.form}>
        <label className={styles.label}>
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={styles.input}
            required
            autoComplete="email"
          />
        </label>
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
        <label className={styles.label}>
          Password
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
        <button type="submit" className={styles.btn} disabled={loading || status === 'checking'}>
          {loading ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <div className={styles.divider}>
        <span>or</span>
      </div>
      <button type="button" onClick={handleGoogle} className={styles.oauthBtn}>
        <GoogleIcon />
        Continue with Google
      </button>
      <p className={styles.footer}>
        Have an account?{' '}
        <Link href={next === '/' ? '/login' : `/login?next=${encodeURIComponent(next)}`}>
          Sign in
        </Link>
      </p>
    </AuthCard>
  );
}
