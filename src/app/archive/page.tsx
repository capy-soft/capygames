import type { Metadata } from 'next';
import Link from 'next/link';

import styles from '@/components/content.module.css';
import { Nudge } from '@/components/nudge';
import { SiteHeader } from '@/components/site-header';
import { TimeZoneSync } from '@/components/time-zone-sync';
import { TrackOnMount } from '@/components/track-on-mount';
import { createMetadata } from '@/lib/metadata';
import { GAMES } from '@/lib/rules';
import { getToday } from '@/lib/today';
import { createServiceClient } from '@/server/supabase-service';
import { getViewer } from '@/server/viewer';

export const metadata: Metadata = createMetadata({
  title: 'Puzzle Archive — Past Daily Puzzles',
  description: 'Past daily Nonogram, Sudoku, Kakuro, Bridges and Nonomini puzzles on Capygames.',
  path: '/archive',
});

const DAYS = 60;

export default async function ArchivePage() {
  const viewer = await getViewer();
  const today = await getToday();
  const premium = viewer.tier === 'premium';

  const { data: puzzles } = await createServiceClient()
    .from('puzzles')
    .select('id, game, play_date')
    .lt('play_date', today)
    .order('play_date', { ascending: false })
    .limit(DAYS * GAMES.length);

  const solved = new Set<number>();
  if (viewer.user && puzzles?.length) {
    const { data: progress } = await viewer.supabase
      .from('progress')
      .select('puzzle_id, status')
      .in(
        'puzzle_id',
        puzzles.map((p) => p.id),
      );
    progress?.forEach((p) => {
      if (p.status === 'solved') solved.add(p.puzzle_id);
    });
  }

  const byDate = new Map<string, { id: number; game: string }[]>();
  puzzles?.forEach((p) => {
    const day = byDate.get(p.play_date) ?? [];
    day.push(p);
    byDate.set(p.play_date, day);
  });
  const order = new Map(GAMES.map((g, i) => [g.id, i]));

  return (
    <main className={styles.main}>
      <TimeZoneSync today={today} />
      <SiteHeader viewer={viewer} />
      {!premium && (
        <TrackOnMount event="archive_locked_viewed" props={{ tier: viewer.tier, game: 'all' }} />
      )}
      <p className={styles.eyebrow}>Archive</p>
      <h1 className={styles.h1}>Past daily puzzles</h1>
      <p className={styles.lede}>
        {premium
          ? "Pick a day. Archive solves don't affect streaks."
          : 'Every past puzzle. Available with Premium.'}
      </p>

      {!premium && (
        <Nudge
          placement={`archive_${viewer.tier}`}
          kind={viewer.tier === 'guest' ? 'signup' : 'upgrade'}
          title="Unlock the archive"
          cta="Go Premium"
          compact
          href="/premium?from=/archive"
        />
      )}

      {byDate.size === 0 ? (
        <p className={styles.empty}>Nothing here yet.</p>
      ) : (
        <ul className={styles.list}>
          {[...byDate.entries()].map(([date, games]) => (
            <li key={date} className={styles.row}>
              <span className={styles.rowDate}>{date}</span>
              <div className={`${styles.rowMain} ${styles.chips}`}>
                {games
                  .sort((a, b) => (order.get(a.game) ?? 0) - (order.get(b.game) ?? 0))
                  .map((p) => {
                    const name = GAMES.find((g) => g.id === p.game)?.name ?? p.game;
                    const done = solved.has(p.id);
                    return premium ? (
                      <Link
                        key={p.id}
                        href={`/play/${p.game}/${date}`}
                        className={`${styles.chip}${done ? ` ${styles.chipDone}` : ''}`}
                      >
                        {done ? '✓ ' : ''}
                        {name}
                      </Link>
                    ) : (
                      <Link
                        key={p.id}
                        href={`/play/${p.game}/${date}`}
                        className={`${styles.chip} ${styles.chipLocked}`}
                        aria-label={`${name}, ${date} (Premium)`}
                      >
                        <span aria-hidden="true">🔒</span>
                        {name}
                      </Link>
                    );
                  })}
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
