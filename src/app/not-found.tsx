import type { Metadata } from 'next';
import Link from 'next/link';

import styles from '@/components/content.module.css';
import { SiteHeader } from '@/components/site-header';
import { getViewer } from '@/server/viewer';

export const metadata: Metadata = {
  title: 'Page not found',
  robots: { index: false, follow: true },
};

export default async function NotFound() {
  const viewer = await getViewer();
  return (
    <main className={styles.main}>
      <SiteHeader viewer={viewer} />
      <p className={styles.eyebrow}>404</p>
      <h1 className={styles.h1}>This page doesn’t exist</h1>
      <p className={styles.lede}>The link may be out of date, or the address may have a typo.</p>
      <p>
        <Link href="/" className={styles.btn}>
          Play today’s puzzles
        </Link>
      </p>
    </main>
  );
}
