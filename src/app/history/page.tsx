import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import styles from '@/components/content.module.css';
import { Nudge } from '@/components/nudge';
import { SiteHeader } from '@/components/site-header';
import { TimeZoneSync } from '@/components/time-zone-sync';
import { fmt } from '@/lib/daily';
import { createMetadata } from '@/lib/metadata';
import { GAMES } from '@/lib/rules';
import { liveStreak } from '@/lib/streak';
import { getToday } from '@/lib/today';
import { createServiceClient } from '@/server/supabase-service';
import { getViewer } from '@/server/viewer';

export const metadata: Metadata = createMetadata({
  title: 'Your history & stats',
  description: 'Your Capygames solve history: times, streaks and every puzzle you have played.',
  path: '/history',
  noIndex: true,
});

export default async function HistoryPage() {
  const viewer = await getViewer();
  if (!viewer.user) redirect('/login?next=/history');
  const { supabase, user, tier } = viewer;
  const today = await getToday();

  const [{ data: stats }, { data: progress }] = await Promise.all([
    supabase
      .from('stats')
      .select('game, current_streak, longest_streak, best_seconds, total_solved, last_solved_date')
      .eq('user_id', user.id),
    supabase
      .from('progress')
      .select('puzzle_id, status, duration_seconds, assisted, updated_at')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false })
      .limit(100),
  ]);

  // puzzles has no client read policy, so look up dates with the service role.
  const ids = progress?.map((p) => p.puzzle_id) ?? [];
  const { data: puzzles } = ids.length
    ? await createServiceClient().from('puzzles').select('id, game, play_date').in('id', ids)
    : { data: [] as { id: number; game: string; play_date: string }[] };
  const pz = new Map((puzzles ?? []).map((p) => [p.id, p]));

  const rows = (progress ?? [])
    .flatMap((p) => {
      const puzzle = pz.get(p.puzzle_id);
      return puzzle ? [{ ...p, puzzle }] : [];
    })
    .sort((a, b) => (a.puzzle.play_date < b.puzzle.play_date ? 1 : -1));

  const statByGame = new Map((stats ?? []).map((s) => [s.game, s]));
  const totalSolved = rows.filter((r) => r.status === 'solved').length;

  return (
    <main className={styles.main}>
      <TimeZoneSync today={today} />
      <SiteHeader viewer={viewer} />
      <p className={styles.eyebrow}>History</p>
      <h1 className={styles.h1}>Your puzzles</h1>
      <p className={styles.lede}>
        {totalSolved > 0 ? `${totalSolved} solved.` : "No solves yet. Today's puzzles are waiting."}
      </p>

      <div className={styles.statGrid}>
        {GAMES.map((g) => {
          const s = statByGame.get(g.id);
          return (
            <div key={g.id} className={styles.statCard}>
              <div className={styles.statTitle}>{g.name}</div>
              <div className={styles.statRow}>
                <span>Streak</span>
                <b>{liveStreak(s?.current_streak, s?.last_solved_date, today)}</b>
              </div>
              <div className={styles.statRow}>
                <span>Longest</span>
                <b>{s?.longest_streak ?? 0}</b>
              </div>
              <div className={styles.statRow}>
                <span>Best time</span>
                <b>{s?.best_seconds ? fmt(s.best_seconds) : '—'}</b>
              </div>
              <div className={styles.statRow}>
                <span>Solved</span>
                <b>{s?.total_solved ?? 0}</b>
              </div>
            </div>
          );
        })}
      </div>

      <h2 className={styles.h2}>Recent</h2>
      {rows.length === 0 ? (
        <p className={`${styles.card} ${styles.empty}`}>
          Nothing yet. <Link href="/">Play today</Link>
        </p>
      ) : (
        <ul className={styles.list}>
          {rows.map((r) => {
            const g = GAMES.find((x) => x.id === r.puzzle.game);
            const label =
              r.status === 'solved'
                ? `${r.duration_seconds ? fmt(r.duration_seconds) : 'Solved'}${r.assisted ? ' · assisted' : ''}`
                : 'In progress';
            return (
              <li key={r.puzzle_id} className={styles.row}>
                <span className={styles.rowDate}>{r.puzzle.play_date}</span>
                <span className={styles.rowMain}>
                  {tier === 'premium' ? (
                    <Link href={`/play/${r.puzzle.game}/${r.puzzle.play_date}`}>{g?.name}</Link>
                  ) : (
                    g?.name
                  )}
                </span>
                <span className={styles.rowMeta}>{label}</span>
              </li>
            );
          })}
        </ul>
      )}

      {tier !== 'premium' && (
        <div style={{ marginTop: 18 }}>
          <Nudge
            placement="history_free"
            kind="upgrade"
            title="Missed a day?"
            body="Play past puzzles with Premium."
            cta="Go Premium"
            href="/premium?from=/history"
          />
        </div>
      )}
    </main>
  );
}
