import Link from 'next/link';

import { TrackOnMount } from '@/components/track-on-mount';
import type { Tier } from '@/lib/viewer';

import styles from './content.module.css';

export function ArchiveLocked({
  tier,
  gameName,
  date,
  returnTo,
}: {
  tier: Tier;
  gameName: string;
  date: string;
  returnTo: string;
}) {
  const isGuest = tier === 'guest';
  return (
    <main className={styles.main} style={{ textAlign: 'center', paddingTop: '12vh' }}>
      <TrackOnMount event="archive_locked_viewed" props={{ tier, game: gameName }} />
      <p className={styles.eyebrow}>Archive · {date}</p>
      <h1 className={styles.h1}>Premium puzzle</h1>
      <p className={styles.lede}>Past {gameName} puzzles are available with Premium.</p>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          maxWidth: 320,
          margin: '0 auto',
        }}
      >
        <Link href={`/premium?from=${encodeURIComponent(returnTo)}`} className={styles.btn}>
          Go Premium
        </Link>
        {isGuest && (
          <Link
            href={`/signup?next=${encodeURIComponent('/premium')}`}
            className={`${styles.btn} ${styles.btnGhost}`}
          >
            Sign up
          </Link>
        )}
        <Link href="/" className={styles.muted}>
          Play today instead
        </Link>
      </div>
    </main>
  );
}
