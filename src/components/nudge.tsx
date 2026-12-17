'use client';

import Link from 'next/link';
import { useEffect } from 'react';

import { trackEvent } from '@/lib/analytics';

import styles from './nudge.module.css';

interface Props {
  /** Where the nudge is shown, e.g. "result_guest" — used in analytics. */
  placement: string;
  kind: 'signup' | 'upgrade';
  title: string;
  body?: string;
  cta: string;
  href: string;
  compact?: boolean;
}

/** A sign-up or upgrade prompt that reports impressions and clicks. */
export function Nudge({ placement, kind, title, body, cta, href, compact }: Props) {
  useEffect(() => {
    trackEvent('nudge_shown', { placement, kind });
  }, [placement, kind]);

  return (
    <div
      className={`${styles.nudge} ${kind === 'upgrade' ? styles.upgrade : ''} ${compact ? styles.compact : ''}`}
    >
      <div className={styles.text}>
        <strong className={styles.title}>{title}</strong>
        {body && <span className={styles.body}>{body}</span>}
      </div>
      <Link
        href={href}
        className={styles.cta}
        onClick={() => trackEvent('nudge_clicked', { placement, kind })}
      >
        {cta}
      </Link>
    </div>
  );
}
