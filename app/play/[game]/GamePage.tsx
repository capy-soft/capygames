"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import StartScreen from "@/components/StartScreen";
import GameClock from "@/components/GameClock";
import ThemeToggle from "@/components/ThemeToggle";
import Sudoku from "@/components/games/Sudoku";
import Nonogram from "@/components/games/Nonogram";
import Kakuro from "@/components/games/Kakuro";
import Bridges from "@/components/games/Bridges";
import type { KCell } from "@/lib/games/kakuro";
import type { Island } from "@/lib/games/bridges";
import { getGuestProgress, setGuestProgress } from "@/lib/guestProgress";
import { trackEvent } from "@/lib/analytics";
import type { Tier } from "@/lib/viewer";
import styles from "./GamePage.module.css";

interface Props {
  game: string;
  gameName: string;
  gameJp: string;
  glyph: string;
  rule: string;
  puzzleId: number;
  puzzleData: Record<string, unknown>;
  dailyNumber: number;
  streak: number;
  bestSeconds: number | null;
  tier: Tier;
  isArchive: boolean;
  /** The puzzle's UTC date (YYYY-MM-DD) — today, or a past day in the archive. */
  playDate: string;
  initialStatus: "new" | "in_progress" | "solved";
  solvedSeconds?: number | null;
  solvedAnswer?: string | null;
}

export default function GamePage({
  game, gameName, gameJp, glyph, rule,
  puzzleId, puzzleData, dailyNumber, streak, bestSeconds,
  tier, isArchive, playDate, initialStatus, solvedSeconds, solvedAnswer,
}: Props) {
  const isAuthenticated = tier !== "guest";
  const storageKey = `sg_start_${puzzleId}`;

  // Never pre-render the game — keeps the puzzle hidden behind the start screen
  const [gameReady, setGameReady] = useState(false);
  const [showStart, setShowStart] = useState(true);
  const [status, setStatus] = useState(initialStatus);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  // Stateful so handleSolve can update them from the API response
  const [currentStreak, setCurrentStreak] = useState(streak);
  const [currentBest, setCurrentBest] = useState(bestSeconds);

  // Restore startedAt: sessionStorage first (fast path), then localStorage (survives tab close)
  useEffect(() => {
    const stored = sessionStorage.getItem(storageKey);
    if (stored) {
      setStartedAt(Number(stored));
      return;
    }
    const prog = getGuestProgress(playDate)[game];
    if (prog?.startedAt) {
      setStartedAt(prog.startedAt);
      sessionStorage.setItem(storageKey, String(prog.startedAt));
    }
  }, [storageKey, game, playDate]);

  // For guests only: sync status from localStorage (server can't see guest progress).
  // Authenticated users trust the DB — localStorage may be stale after PostLoginMigrate clears it.
  useEffect(() => {
    if (isAuthenticated) return;
    const prog = getGuestProgress(playDate)[game];
    if (!prog) return;
    setStatus(prog.status);
  }, [game, isAuthenticated, playDate]);

  function handlePlay() {
    setGameReady(true);
    setShowStart(false);
    // Don't touch progress for already-completed games
    if (status === "solved") return;
    if (!startedAt) {
      const t = Date.now();
      setStartedAt(t);
      sessionStorage.setItem(storageKey, String(t));
      setGuestProgress(playDate, game, "in_progress", null, t);
      trackEvent("game_started", { game, tier, archive: isArchive });
    } else {
      setGuestProgress(playDate, game, "in_progress", null);
    }
  }

  async function handleSolve(seconds: number, assisted: boolean, submission: unknown) {
    // Hold win state visible for at least 1.5s before showing the result screen
    const delay = new Promise<void>((r) => setTimeout(r, 1500));
    let confirmed = false;
    try {
      const res = await fetch("/api/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ game, date: playDate, clientSeconds: seconds, submission, assisted }),
      });
      if (res.ok) {
        const data = await res.json() as { streak?: number; best?: number | null };
        if (data.streak != null) setCurrentStreak(data.streak);
        if (data.best != null) setCurrentBest(data.best);
        // Only confirm solve locally once the server has recorded it
        setStatus("solved");
        setGuestProgress(playDate, game, "solved", seconds);
        confirmed = true;
        trackEvent("game_solved", { game, tier, archive: isArchive, seconds, assisted });
      } else {
        trackEvent("game_solve_failed", { game, status: res.status });
      }
    } catch {
      // Network error: win banner stays, start screen not shown — user can retry on revisit
    }
    await delay;
    if (confirmed) setShowStart(true);
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link href="/" className={styles.brand}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/favicon.svg" alt="" className={styles.logo} />
          <span className={styles.wordmark}>
            Capy<span>games</span>
          </span>
        </Link>
        <div className={styles.headerRight}>
          <span className={styles.meta}>
            {gameName} · Daily #{dailyNumber}
          </span>
          {startedAt && <GameClock startedAt={startedAt} paused={showStart || status === "solved"} />}
          <ThemeToggle />
        </div>
      </header>

      {showStart && (
        <StartScreen
          gameName={gameName}
          gameJp={gameJp}
          glyph={glyph}
          rule={rule}
          dailyNumber={dailyNumber}
          streak={currentStreak}
          bestSeconds={currentBest}
          status={status}
          startedAt={startedAt}
          onPlay={handlePlay}
          game={game}
          tier={tier}
          isArchive={isArchive}
          playDate={playDate}
        />
      )}

      {gameReady && game === "sudoku" && (
        <Sudoku
          puzzleId={puzzleId}
          clues={(puzzleData as { clues: string }).clues}
          startedAt={startedAt}
          initialSolved={status === "solved"}
          glyph={glyph}
          onSolve={handleSolve}
        />
      )}

      {gameReady && (game === "nonogram" || game === "nonomini") && (
        <Nonogram
          puzzleId={puzzleId}
          clues={(puzzleData as { clues: { rows: number[][]; cols: number[][] } }).clues}
          startedAt={startedAt}
          initialSolved={status === "solved"}
          solvedSeconds={solvedSeconds}
          solvedAnswer={solvedAnswer}
          onSolve={handleSolve}
        />
      )}

      {gameReady && game === "kakuro" && (
        <Kakuro
          puzzleId={puzzleId}
          cells={(puzzleData as { cells: KCell[][] }).cells}
          startedAt={startedAt}
          initialSolved={status === "solved"}
          solvedSeconds={solvedSeconds}
          solvedAnswer={solvedAnswer}
          onSolve={handleSolve}
        />
      )}

      {gameReady && game === "bridges" && (() => {
        const bd = puzzleData as { islands: Island[]; w: number; h: number };
        return (
          <Bridges
            puzzleId={puzzleId}
            islands={bd.islands}
            w={bd.w}
            h={bd.h}
            startedAt={startedAt}
            initialSolved={status === "solved"}
            solvedSeconds={solvedSeconds}
            onSolve={handleSolve}
          />
        );
      })()}

      {gameReady && game !== "sudoku" && game !== "nonogram" && game !== "nonomini" && game !== "kakuro" && game !== "bridges" && (
        <div style={{ padding: "2rem", textAlign: "center", fontFamily: "var(--kaku)", color: "var(--ink-soft)" }}>
          {gameName} coming soon.
        </div>
      )}
    </main>
  );
}
