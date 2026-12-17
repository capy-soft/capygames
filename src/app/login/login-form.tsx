'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { AuthCard, GoogleIcon } from '@/components/auth/auth-card';
import { trackEvent } from '@/lib/analytics';
import { migrateGuestProgress } from '@/lib/guest-progress';
import { createClient } from '@/lib/supabase/client';

import styles from '../auth.module.css';

export function LoginForm({ next, initialError }: { next: string; initialError: string | null }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(initialError);
  const [unconfirmed, setUnconfirmed] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setUnconfirmed(false);
    setLoading(true);
    const supabase = createClient();
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
    if (authError) {
      const notConfirmed = authError.code === 'email_not_confirmed';
      trackEvent('login_failed', { reason: authError.code ?? 'unknown' });
      setUnconfirmed(notConfirmed);
      setError(
        notConfirmed
          ? 'Please confirm your email first — check your inbox for the link.'
          : authError.code === 'invalid_credentials'
            ? 'Wrong email or password.'
            : authError.message,
      );
      setLoading(false);
      return;
    }
    trackEvent('login_succeeded', { method: 'password' });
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
    setLoading(true);
    const supabase = createClient();
    const { error: e } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: {
        emailRedirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });
    setLoading(false);
    if (e) setError(e.message);
    else {
      setError(null);
      setUnconfirmed(false);
      setNotice(`We sent a new confirmation link to ${email}.`);
    }
  }

  async function handleGoogle() {
    trackEvent('oauth_started', { provider: 'google', from: 'login' });
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
  }

  const signupHref = next === '/' ? '/signup' : `/signup?next=${encodeURIComponent(next)}`;

  return (
    <AuthCard title="Sign in">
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
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={styles.input}
            required
            autoComplete="current-password"
          />
        </label>
        <Link href="/forgot-password" className={styles.forgot}>
          Forgot password?
        </Link>
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        {unconfirmed && (
          <p className={styles.sub} style={{ margin: 0 }}>
            <button
              type="button"
              className={styles.linkBtn}
              onClick={resend}
              disabled={loading || !email}
            >
              Resend confirmation email
            </button>
          </p>
        )}
        {notice && (
          <p className={styles.notice} role="status">
            {notice}
          </p>
        )}
        <button type="submit" className={styles.btn} disabled={loading}>
          {loading ? 'Signing in…' : 'Sign in'}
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
        No account? <Link href={signupHref}>Sign up</Link>
      </p>
    </AuthCard>
  );
}
