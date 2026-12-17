import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';

import { HubTiles } from '@/components/hub-tiles';
import { JsonLd } from '@/components/json-ld';
import { Nudge } from '@/components/nudge';
import { PostLoginMigrate } from '@/components/post-login-migrate';
import { SiteHeader } from '@/components/site-header';
import { TimeZoneSync } from '@/components/time-zone-sync';
import { createMetadata } from '@/lib/metadata';
import { GAMES } from '@/lib/rules';
import { getToday } from '@/lib/today';
import { createServiceClient } from '@/server/supabase-service';
import { getViewer } from '@/server/viewer';
import { siteConfig } from '@/site.config';

import styles from './page.module.css';

export const metadata: Metadata = createMetadata({
  title: { absolute: 'Capygames — Daily Nonogram, Sudoku, Kakuro & Bridges Puzzles' },
  path: '/',
});

interface GameStatus {
  status: 'in_progress' | 'solved';
  duration_seconds: number | null;
}

export default async function Home() {
  const today = await getToday();
  const viewer = await getViewer();
  const progressMap: Record<string, GameStatus> = {};

  if (viewer.user) {
    try {
      const { data: puzzles } = await createServiceClient()
        .from('puzzles')
        .select('id, game')
        .eq('play_date', today);
      if (puzzles?.length) {
        const { data: progress } = await viewer.supabase
          .from('progress')
          .select('puzzle_id, status, duration_seconds')
          .in(
            'puzzle_id',
            puzzles.map((p) => p.id),
          );
        puzzles.forEach((p) => {
          const pr = progress?.find((r) => r.puzzle_id === p.id);
          if (pr)
            progressMap[p.game] = {
              status: pr.status as GameStatus['status'],
              duration_seconds: pr.duration_seconds,
            };
        });
      }
    } catch {
      // DB error — tiles fall back to "New"
    }
  }

  const doneCount = Object.values(progressMap).filter((p) => p.status === 'solved').length;

  return (
    <main className={styles.main}>
      <TimeZoneSync today={today} />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: 'Daily puzzles',
          itemListElement: GAMES.map((g, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: `Daily ${g.name}`,
            url: `${siteConfig.url}/play/${g.id}`,
          })),
        }}
      />
      <Suspense>
        <PostLoginMigrate />
      </Suspense>
      <SiteHeader viewer={viewer} />

      <div className={styles.hero}>
        <p className={styles.eyebrow}>Daily · Puzzle</p>
        <h1 className={styles.heroHead}>Daily logic puzzles.</h1>
        <p className={styles.heroSub}>
          {doneCount > 0 ? `${doneCount} solved today.` : 'A new puzzle in each game, every day.'}
        </p>
      </div>

      {viewer.tier === 'guest' && (
        <Nudge
          placement="hub_guest"
          kind="signup"
          title="Save your times and streaks"
          cta="Sign up"
          compact
          href="/signup"
        />
      )}

      <HubTiles
        games={GAMES}
        serverProgress={progressMap}
        isAuthenticated={viewer.tier !== 'guest'}
        today={today}
      />

      {viewer.tier === 'free' && doneCount === GAMES.length && (
        <div style={{ marginTop: 18 }}>
          <Nudge
            placement="hub_all_done"
            kind="upgrade"
            title="All solved today"
            body="Keep going with past puzzles."
            cta="Premium"
            href="/premium?from=/archive"
          />
        </div>
      )}

      <section className={styles.about} aria-label="About Capygames">
        <p>
          Capygames brings classic logic puzzles together in one place, with a fresh puzzle in each
          game every day. Sign in to keep your times and streaks.
        </p>
        <ul className={styles.guides}>
          {GAMES.map((g) => (
            <li key={g.id}>
              <Link href={`/how-to-play/${g.id}`}>How to play {g.name}</Link>
            </li>
          ))}
          <li>
            <Link href="/archive">Puzzle archive</Link>
          </li>
        </ul>
      </section>
    </main>
  );
}
