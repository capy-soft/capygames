import Link from "next/link";
import type { Tier } from "@/lib/viewer";
import TrackOnMount from "@/components/TrackOnMount";
import styles from "./Content.module.css";

export default function ArchiveLocked({ tier, gameName, date, returnTo }: { tier: Tier; gameName: string; date: string; returnTo: string }) {
  const isGuest = tier === "guest";
  return (
    <main className={styles.main} style={{ textAlign: "center", paddingTop: "12vh" }}>
      <TrackOnMount event="archive_locked_viewed" props={{ tier, game: gameName }} />
      <p className={styles.eyebrow}>Archive · {date}</p>
      <h1 className={styles.h1}>Past puzzles are a Premium perk</h1>
      <p className={styles.lede}>
        Today&apos;s {gameName} is free for everyone. Premium unlocks every past puzzle in every game, so a missed day is never lost.
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 320, margin: "0 auto" }}>
        <Link href={`/premium?from=${encodeURIComponent(returnTo)}`} className={styles.btn}>See Premium</Link>
        {isGuest && (
          <Link href={`/signup?next=${encodeURIComponent("/premium")}`} className={`${styles.btn} ${styles.btnGhost}`}>
            Create a free account first
          </Link>
        )}
        <Link href="/" className={styles.muted}>Play today&apos;s puzzles</Link>
      </div>
    </main>
  );
}
