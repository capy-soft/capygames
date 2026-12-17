'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

import { GameClock } from '@/components/game-clock';
import { Bridges } from '@/components/games/bridges';
import { Kakuro } from '@/components/games/kakuro';
import { Nonogram } from '@/components/games/nonogram';
import { Sudoku } from '@/components/games/sudoku';
import { StartScreen } from '@/components/start-screen';
import { ThemeToggle } from '@/components/theme-toggle';
import { seedTimer, stopTimer, timerStarted, usePuzzleTimer } from '@/components/use-puzzle-timer';
import { trackEvent } from '@/lib/analytics';
import type { Island } from '@/lib/games/bridges';
import type { KCell } from '@/lib/games/kakuro';
import { getGuestProgress, setGuestProgress } from '@/lib/guest-progress';
import type { Tier } from '@/lib/viewer';

import styles from './game-page.module.css';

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
  initialStatus: 'new' | 'in_progress' | 'solved';
  solvedSeconds?: number | null;
  solvedAnswer?: string | null;
}

export function GamePage({
  game,
  gameName,
  gameJp,
  glyph,
  rule,
  puzzleId,
  puzzleData,
  dailyNumber,
  streak,
  bestSeconds,
  tier,
  isArchive,
  playDate,
  initialStatus,
  solvedSeconds,
  solvedAnswer,
}: Props) {
  const isAuthenticated = tier !== 'guest';

  // Never pre-render the game — keeps the puzzle hidden behind the start screen
  const [gameReady, setGameReady] = useState(false);
  const [showStart, setShowStart] = useState(true);
  const [status, setStatus] = useState(initialStatus);
  // The recorded solve time; the live timer is only for unsolved puzzles.
  const [finalSeconds, setFinalSeconds] = useState<number | null>(solvedSeconds ?? null);
  const [saving, setSaving] = useState(false);
  // Stateful so handleSolve can update them from the API response
  const [currentStreak, setCurrentStreak] = useState(streak);
  const [currentBest, setCurrentBest] = useState(bestSeconds);

  // The one clock: runs only while the board is showing, unsolved, and not
  // waiting on the server. The tab being hidden pauses it too.
  const timer = usePuzzleTimer(puzzleId, gameReady && !showStart && status !== 'solved' && !saving);
  const shownSeconds = status === 'solved' ? (finalSeconds ?? timer.seconds) : timer.seconds;

  // For guests only: sync status from localStorage (server can't see guest progress).
  // Authenticated users trust the DB — localStorage may be stale after PostLoginMigrate clears it.
  useEffect(() => {
    if (isAuthenticated) return;
    // localStorage is only readable after hydration, so this can't be initial state.
    const prog = getGuestProgress(playDate)[game];
    if (!prog) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- syncs from localStorage after hydration
    setStatus(prog.status);
    if (prog.status === 'solved' && prog.duration_seconds != null)
      setFinalSeconds(prog.duration_seconds);
  }, [game, isAuthenticated, playDate]);

  function handlePlay() {
    setGameReady(true);
    setShowStart(false);
    // Don't touch progress for already-completed games
    if (status === 'solved') return;
    if (!timerStarted(puzzleId)) {
      // Carry over a start time saved before the timer kept active time.
      const legacy =
        Number(sessionStorage.getItem(`sg_start_${puzzleId}`)) ||
        getGuestProgress(playDate)[game]?.startedAt;
      if (legacy) seedTimer(puzzleId, Date.now() - legacy);
      else trackEvent('game_started', { game, tier, archive: isArchive });
    }
    setGuestProgress(playDate, game, 'in_progress', null);
    // The server's own start time is what a ranked solve is checked against.
    if (isAuthenticated) {
      fetch('/api/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ game, date: playDate }),
      }).catch(() => undefined);
    }
  }

  async function handleSolve(assisted: boolean, submission: unknown) {
    const seconds = stopTimer(puzzleId);
    setSaving(true);
    // Hold win state visible for at least 1.5s before showing the result screen
    const delay = new Promise<void>((r) => setTimeout(r, 1500));
    let confirmed = false;
    try {
      const res = await fetch('/api/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          game,
          date: playDate,
          clientSeconds: seconds,
          submission,
          assisted,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          streak?: number | null;
          best?: number | null;
          seconds?: number;
        };
        if (data.streak != null) setCurrentStreak(data.streak);
        if (data.best != null) setCurrentBest(data.best);
        const recorded = data.seconds ?? seconds;
        // Only confirm solve locally once the server has recorded it
        setFinalSeconds(recorded);
        setStatus('solved');
        setGuestProgress(playDate, game, 'solved', recorded);
        confirmed = true;
        trackEvent('game_solved', { game, tier, archive: isArchive, seconds: recorded, assisted });
      } else {
        trackEvent('game_solve_failed', { game, status: res.status });
      }
    } catch {
      // Network error: win banner stays, start screen not shown — user can retry on revisit
    }
    await delay;
    if (confirmed) setShowStart(true);
    else setSaving(false);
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
          <h1 className={styles.meta}>
            {gameName} · Daily #{dailyNumber}
          </h1>
          {(timer.started || status === 'solved') && <GameClock seconds={shownSeconds} />}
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
          elapsedSeconds={timer.seconds}
          onPlay={handlePlay}
          game={game}
          tier={tier}
          isArchive={isArchive}
          playDate={playDate}
        />
      )}

      {gameReady && game === 'sudoku' && (
        <Sudoku
          puzzleId={puzzleId}
          clues={(puzzleData as { clues: string }).clues}
          seconds={shownSeconds}
          initialSolved={status === 'solved'}
          glyph={glyph}
          onSolve={handleSolve}
        />
      )}

      {gameReady && (game === 'nonogram' || game === 'nonomini') && (
        <Nonogram
          puzzleId={puzzleId}
          clues={(puzzleData as { clues: { rows: number[][]; cols: number[][] } }).clues}
          seconds={shownSeconds}
          initialSolved={status === 'solved'}
          solvedAnswer={solvedAnswer}
          onSolve={handleSolve}
        />
      )}

      {gameReady && game === 'kakuro' && (
        <Kakuro
          puzzleId={puzzleId}
          cells={(puzzleData as { cells: KCell[][] }).cells}
          seconds={shownSeconds}
          initialSolved={status === 'solved'}
          solvedAnswer={solvedAnswer}
          onSolve={handleSolve}
        />
      )}

      {gameReady &&
        game === 'bridges' &&
        (() => {
          const bd = puzzleData as { islands: Island[]; w: number; h: number };
          return (
            <Bridges
              puzzleId={puzzleId}
              islands={bd.islands}
              w={bd.w}
              h={bd.h}
              seconds={shownSeconds}
              initialSolved={status === 'solved'}
              onSolve={handleSolve}
            />
          );
        })()}

      {gameReady &&
        game !== 'sudoku' &&
        game !== 'nonogram' &&
        game !== 'nonomini' &&
        game !== 'kakuro' &&
        game !== 'bridges' && (
          <div
            style={{
              padding: '2rem',
              textAlign: 'center',
              fontFamily: 'var(--kaku)',
              color: 'var(--ink-soft)',
            }}
          >
            {gameName} coming soon.
          </div>
        )}
    </main>
  );
}
