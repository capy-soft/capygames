import { Suspense } from "react";
import Link from "next/link";
import { GAMES } from "@/lib/rules";
import { createServiceClient } from "@/lib/supabase/service";
import { todayUTC } from "@/lib/daily";
import { getViewer } from "@/lib/viewer";
import { SITE_URL, SITE_NAME } from "@/lib/site";
import SiteHeader from "@/components/SiteHeader";
import HubTiles from "@/components/HubTiles";
import PostLoginMigrate from "@/components/PostLoginMigrate";
import Nudge from "@/components/Nudge";
import JsonLd from "@/components/JsonLd";
import type { Metadata } from "next";
import styles from "./page.module.css";

export const metadata: Metadata = { alternates: { canonical: "/" } };

interface GameStatus {
  status: "in_progress" | "solved";
  duration_seconds: number | null;
}

export default async function Home() {
  const today = todayUTC();
  const viewer = await getViewer();
  const progressMap: Record<string, GameStatus> = {};

  if (viewer.user) {
    try {
      const { data: puzzles } = await createServiceClient().from("puzzles").select("id, game").eq("play_date", today);
      if (puzzles?.length) {
        const { data: progress } = await viewer.supabase
          .from("progress")
          .select("puzzle_id, status, duration_seconds")
          .in("puzzle_id", puzzles.map((p) => p.id));
        puzzles.forEach((p) => {
          const pr = progress?.find((r) => r.puzzle_id === p.id);
          if (pr) progressMap[p.game] = { status: pr.status as GameStatus["status"], duration_seconds: pr.duration_seconds };
        });
      }
    } catch {
      // DB error — tiles fall back to "New"
    }
  }

  const doneCount = Object.values(progressMap).filter((p) => p.status === "solved").length;

  return (
    <main className={styles.main}>
      <JsonLd data={[
        {
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: SITE_NAME,
          url: SITE_URL,
          description: "Free daily puzzle games: Nonogram, Nonomini, Sudoku, Bridges and Kakuro.",
        },
        {
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Daily puzzles",
          itemListElement: GAMES.map((g, i) => ({ "@type": "ListItem", position: i + 1, name: `Daily ${g.name}`, url: `${SITE_URL}/play/${g.id}` })),
        },
      ]} />
      <Suspense>
        <PostLoginMigrate />
      </Suspense>
      <SiteHeader viewer={viewer} />

      <div className={styles.hero}>
        <p className={styles.eyebrow}>Daily · Puzzle</p>
        <h1 className={styles.heroHead}>Five free puzzles, every day.</h1>
        <p className={styles.heroSub}>
          {doneCount > 0
            ? `${doneCount} of ${GAMES.length} done today.`
            : "Nonogram, Sudoku, Kakuro, Bridges and Nonomini — free and ad-free, with a new puzzle in each at midnight UTC."}
        </p>
      </div>

      {viewer.tier === "guest" && (
        <Nudge
          placement="hub_guest"
          kind="signup"
          title="Keep your streaks"
          body="A free account saves your streaks, best times and history on every device."
          cta="Sign up free"
          href="/signup"
        />
      )}

      <HubTiles games={GAMES} serverProgress={progressMap} isAuthenticated={viewer.tier !== "guest"} today={today} />

      {viewer.tier === "free" && doneCount === GAMES.length && (
        <div style={{ marginTop: 18 }}>
          <Nudge
            placement="hub_all_done"
            kind="upgrade"
            title="All five done — nice!"
            body="Want more? Premium unlocks every past puzzle."
            cta="See Premium"
            href="/premium?from=/archive"
          />
        </div>
      )}

      <section className={styles.about} aria-labelledby="about-h">
        <h2 id="about-h" className={styles.aboutHead}>Daily logic puzzles, made to be calm</h2>
        <p>
          Capygames is a small collection of classic Japanese-style logic puzzles. Each game gets one new puzzle a day,
          the same for everyone, and you can solve all of them with logic alone. No guessing, no timers you can&apos;t
          ignore, no ads.
        </p>
        <ul className={styles.guides}>
          {GAMES.map((g) => (
            <li key={g.id}><Link href={`/how-to-play/${g.id}`}>How to play {g.name}</Link></li>
          ))}
          <li><Link href="/archive">Puzzle archive</Link></li>
        </ul>
      </section>
    </main>
  );
}
