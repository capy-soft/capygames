import Link from 'next/link';

import { ThemeToggle } from '@/components/theme-toggle';
import { UserMenu } from '@/components/user-menu';
import type { Viewer } from '@/lib/viewer';

import styles from './site-header.module.css';

export function SiteHeader({ viewer }: { viewer: Viewer }) {
  return (
    <header className={styles.header}>
      <Link href="/" className={styles.brand} aria-label="Capygames — today's puzzles">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/favicon.svg" alt="" className={styles.logo} width={38} height={38} />
        <span className={styles.title}>
          Capy<span>games</span>
        </span>
      </Link>
      <div className={styles.headerRight}>
        <UserMenu username={viewer.username} tier={viewer.tier} />
        <ThemeToggle />
      </div>
    </header>
  );
}
