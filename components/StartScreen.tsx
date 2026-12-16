"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { fmt } from "@/lib/daily";
import Nudge from "@/components/Nudge";
import type { Tier } from "@/lib/viewer";
import styles from "./StartScreen.module.css";

interface Props {
  gameName: string;
  gameJp: string;
  glyph: string;
  rule: string;
  dailyNumber: number;
  streak: number;
  bestSeconds: number | null;
  status: "new" | "in_progress" | "solved";
  startedAt?: number | null;
  onPlay: () => void;
  game: string;
  tier: Tier;
  isArchive: boolean;
  playDate: string;
}

export default function StartScreen({
  gameName, gameJp, glyph, rule, dailyNumber, streak, bestSeconds, status, startedAt, onPlay, game, tier, isArchive, playDate,
}: Props) {
  const [elapsed, setElapsed] = useState(0);

  // Snapshot how much time was already spent — static, not ticking.
  // The live clock only starts once the user clicks Continue.
  useEffect(() => {
    if (status !== "in_progress" || !startedAt) return;
    setElapsed(Math.floor((Date.now() - startedAt) / 1000));
  }, [status, startedAt]);

  const actionLabel =
    status === "solved" ? "See result" :
    status === "in_progress" ? `Continue · ${fmt(elapsed)}` :
    "Play";

  return (
    <div className={styles.scrim}>
      <div className={styles.card}>
        <div
          className={styles.glyph}
          dangerouslySetInnerHTML={{ __html: glyph }}
        />

        <div className={styles.acktitle}>
          {gameName}
          <span className={styles.jp}>{gameJp}</span>
        </div>

        <div className={styles.ackdate}>
          Daily #{dailyNumber}{isArchive ? ` · ${playDate}` : ""}
        </div>

        <p className={styles.ackrule}>
          {rule} <Link href={`/how-to-play/${game}`} className={styles.howTo}>How to play</Link>
        </p>

        <div className={styles.stats}>
          <div className={styles.stat}>
            <div className={styles.statN}>{streak > 0 ? streak : "—"}</div>
            <div className={styles.statL}>Streak</div>
          </div>
          <div className={styles.stat}>
            <div className={styles.statN}>{bestSeconds ? fmt(bestSeconds) : "—"}</div>
            <div className={styles.statL}>Best</div>
          </div>
          <div className={styles.stat}>
            <div className={styles.statN}>—</div>
            <div className={styles.statL}>vs friends</div>
          </div>
        </div>

        {tier === "guest" && status === "solved" && (
          <Nudge
            placement="result_guest"
            kind="signup"
            title="Keep this streak going"
            body="Your solve is only saved in this browser. Create a free account to keep streaks, best times and history."
            cta="Save my progress"
            href={`/signup?next=/play/${game}`}
          />
        )}
        {tier === "guest" && status !== "solved" && (
          <p className={styles.guestNote}>
            Playing as a guest · <Link href={`/signup?next=/play/${game}`}>Sign up free</Link> to save streaks
          </p>
        )}
        {tier === "free" && status === "solved" && !isArchive && (
          <Nudge
            placement="result_free"
            kind="upgrade"
            title="Want another one?"
            body={`Premium unlocks every past ${gameName} — and all the other games — whenever you like.`}
            cta="See Premium"
            href="/premium"
          />
        )}

        <button className={styles.playBtn} onClick={onPlay}>
          {actionLabel}
        </button>

        <Link href={isArchive ? "/archive" : "/"} className={styles.backLink}>
          {isArchive ? "Back to archive" : "Back to today's puzzles"}
        </Link>
      </div>
    </div>
  );
}
