"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { trackEvent } from "@/lib/analytics";
import { AuthCard } from "@/components/auth/AuthCard";
import styles from "../auth.module.css";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const { error: err } = await createClient().auth.resetPasswordForEmail(email, {
      redirectTo: `${location.origin}/auth/callback?next=/reset-password`,
    });
    setLoading(false);
    if (err) { setError(err.message); return; }
    trackEvent("password_reset_requested");
    setSent(true);
  }

  return (
    <AuthCard title="Reset your password">
      {sent ? (
        <p className={styles.notice} role="status">
          If an account exists for <strong>{email}</strong>, a reset link is on its way. Open it on this device.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className={styles.form}>
          <label className={styles.label}>
            Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={styles.input} required autoComplete="email" />
          </label>
          {error && <p className={styles.error} role="alert">{error}</p>}
          <button type="submit" className={styles.btn} disabled={loading}>{loading ? "Sending…" : "Send reset link"}</button>
        </form>
      )}
      <p className={styles.footer}><Link href="/login">Back to sign in</Link></p>
    </AuthCard>
  );
}
