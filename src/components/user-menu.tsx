'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { trackEvent } from '@/lib/analytics';
import { createClient } from '@/lib/supabase/client';
import type { Tier } from '@/lib/viewer';

import styles from './user-menu.module.css';

interface Props {
  username: string | null;
  tier: Tier;
}

export function UserMenu({ username, tier }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleClick(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  if (tier === 'guest') {
    return (
      <div className={styles.guest}>
        <Link href="/login" className={styles.textLink}>
          Sign in
        </Link>
        <Link href="/signup" className={styles.signIn}>
          Sign up
        </Link>
      </div>
    );
  }

  if (!username) {
    return (
      <Link href="/signup/complete" className={styles.signIn}>
        Complete setup →
      </Link>
    );
  }

  async function handleSignOut() {
    setOpen(false);
    trackEvent('signed_out');
    await createClient().auth.signOut();
    router.push('/');
    router.refresh();
  }

  return (
    <div className={styles.wrap} ref={wrapRef}>
      <button
        className={`${styles.avatar}${tier === 'premium' ? ` ${styles.avatarPremium}` : ''}`}
        onClick={() => setOpen((o) => !o)}
        aria-label="Account menu"
        aria-expanded={open}
        aria-haspopup="menu"
      >
        {username.charAt(0).toUpperCase()}
      </button>
      {open && (
        <div className={styles.dropdown} role="menu">
          <span className={styles.dropUsername}>
            {username}
            {tier === 'premium' && <span className={styles.badge}>Premium</span>}
          </span>
          <Link
            href="/history"
            className={styles.item}
            role="menuitem"
            onClick={() => setOpen(false)}
          >
            History &amp; stats
          </Link>
          <Link
            href="/archive"
            className={styles.item}
            role="menuitem"
            onClick={() => setOpen(false)}
          >
            Archive
          </Link>
          {tier === 'premium' ? (
            <Link
              href="/account/billing"
              className={styles.item}
              role="menuitem"
              onClick={() => setOpen(false)}
            >
              Manage subscription
            </Link>
          ) : (
            <Link
              href="/premium"
              className={`${styles.item} ${styles.itemAccent}`}
              role="menuitem"
              onClick={() => setOpen(false)}
            >
              Go Premium
            </Link>
          )}
          <button onClick={handleSignOut} className={styles.signOut} role="menuitem">
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
