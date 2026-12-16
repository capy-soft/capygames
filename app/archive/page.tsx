import type { Metadata } from "next";
import Link from "next/link";
import { GAMES } from "@/lib/rules";
import { todayUTC } from "@/lib/daily";
import { getViewer } from "@/lib/viewer";
import { createServiceClient } from "@/lib/supabase/service";
import SiteHeader from "@/components/SiteHeader";
import Nudge from "@/components/Nudge";
import TrackOnMount from "@/components/TrackOnMount";
import styles from "@/components/Content.module.css";

export const metadata: Metadata = {
  title: "Puzzle Archive — Past Daily Puzzles",
  description: "Every past daily Nonogram, Sudoku, Kakuro, Bridges and Nonomini puzzle from Capygames. Replay any day with Premium.",
  alternates: { canonical: "/archive" },
};

const DAYS = 60;

export default async function ArchivePage() {
  const viewer = await getViewer();
  const today = todayUTC();
  const premium = viewer.tier === "premium";

  const { data: puzzles } = await createServiceClient()
    .from("puzzles")
    .select("id, game, play_date")
    .lt("play_date", today)
    .order("play_date", { ascending: false })
    .limit(DAYS * GAMES.length);

  const solved = new Set<number>();
  if (viewer.user && puzzles?.length) {
    const { data: progress } = await viewer.supabase
      .from("progress")
      .select("puzzle_id, status")
      .in("puzzle_id", puzzles.map((p) => p.id));
    progress?.forEach((p) => { if (p.status === "solved") solved.add(p.puzzle_id); });
  }

  const byDate = new Map<string, { id: number; game: string }[]>();
  puzzles?.forEach((p) => {
    if (!byDate.has(p.play_date)) byDate.set(p.play_date, []);
    byDate.get(p.play_date)!.push(p);
  });
  const order = new Map(GAMES.map((g, i) => [g.id, i]));

  return (
    <main className={styles.main}>
      <SiteHeader viewer={viewer} />
      {!premium && <TrackOnMount event="archive_locked_viewed" props={{ tier: viewer.tier, game: "all" }} />}
      <p className={styles.eyebrow}>Archive</p>
      <h1 className={styles.h1}>Past daily puzzles</h1>
      <p className={styles.lede}>
        {premium
          ? "Pick any day and any game. Archive solves are saved to your history but don't change your streaks."
          : "Missed a day? Every past puzzle stays here. Premium members can play any of them."}
      </p>

      {!premium && (
        <Nudge
          placement={`archive_${viewer.tier}`}
          kind={viewer.tier === "guest" ? "signup" : "upgrade"}
          title="Unlock the whole archive"
          body="Premium: every past puzzle in all five games — $2.99/month or $24/year."
          cta="See Premium"
          href="/premium?from=/archive"
        />
      )}

      {byDate.size === 0 ? (
        <p className={styles.empty}>The archive fills up as days go by — check back tomorrow.</p>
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
                      <Link key={p.id} href={`/play/${p.game}/${date}`} className={`${styles.chip}${done ? ` ${styles.chipDone}` : ""}`}>
                        {done ? "✓ " : ""}{name}
                      </Link>
                    ) : (
                      <Link key={p.id} href={`/play/${p.game}/${date}`} className={`${styles.chip} ${styles.chipLocked}`} aria-label={`${name}, ${date} (Premium)`}>
                        <span aria-hidden="true">🔒</span>{name}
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
