import { NextResponse } from 'next/server';
import { z } from 'zod';

import { checkWin as bridgesCheckWin } from '@/lib/games/bridges';
import { checkWin as kakuroCheckWin } from '@/lib/games/kakuro';
import { checkWin as nonogramCheckWin } from '@/lib/games/nonogram';
import { checkWin as sudokuCheckWin } from '@/lib/games/sudoku';
import { liveStreak } from '@/lib/streak';
import { getToday } from '@/lib/today';
import { canPlayDate } from '@/lib/viewer';
import { trackServer } from '@/server/analytics';
import { createServiceClient } from '@/server/supabase-service';
import { getViewer } from '@/server/viewer';

const MIN_SECONDS = 3; // sub-human floor
// Allowance for request latency and clock rounding when comparing the
// browser's timer with the server's start time.
const CLOCK_SLACK_SECONDS = 5;

const Body = z.object({
  game: z.string({ error: 'Invalid game' }),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, { error: 'Invalid date' })
    .nullish(),
  clientSeconds: z.number({ error: 'Invalid time' }).min(MIN_SECONDS, { error: 'Invalid time' }),
  submission: z.unknown(),
  assisted: z.boolean().nullish(),
});

interface PuzzleRow {
  id: number;
  solution: unknown;
  data: unknown;
}

export async function POST(request: Request) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? 'Invalid request';
    return NextResponse.json({ error: message }, { status: 400 });
  }
  const { game, date, clientSeconds, submission, assisted } = parsed.data;
  const seconds = Math.round(clientSeconds);

  const today = await getToday();
  const playDate = date ?? today;

  // Past puzzles are a Premium feature; today's is open to everyone.
  const viewer = await getViewer();
  if (!canPlayDate(viewer.tier, playDate, today)) {
    await trackServer('archive_blocked', { game, tier: viewer.tier, via: 'complete' });
    return NextResponse.json({ error: 'Premium required' }, { status: 403 });
  }

  // Load puzzle + solution via service role (solution never goes to client)
  const service = createServiceClient();
  const { data, error } = await service
    .from('puzzles')
    .select('id, solution, data')
    .eq('game', game)
    .eq('play_date', playDate)
    .single();
  const puzzle = data as PuzzleRow | null;

  if (error || !puzzle) {
    return NextResponse.json({ error: 'Puzzle not found' }, { status: 404 });
  }

  const valid = validateSubmission(game, submission, puzzle.solution, puzzle.data);
  if (!valid) {
    await trackServer('solve_rejected', { game });
    return NextResponse.json({ error: 'Incorrect solution' }, { status: 400 });
  }

  const { user, tier } = viewer;
  const isDaily = playDate === today;
  await trackServer('solve_recorded', { game, tier, archive: !isDaily });

  if (!user) {
    // Guest mode: just return success, no persistence
    return NextResponse.json({ streak: 0, best: null, rank: null });
  }

  // A time is ranked only if the server saw the puzzle start (/api/start) and
  // the browser's active time fits inside the wall time since then.
  const { data: startedRow } = await service
    .from('progress')
    .select('started_at')
    .eq('user_id', user.id)
    .eq('puzzle_id', puzzle.id)
    .maybeSingle();
  const started = startedRow;
  const startedAt = started?.started_at ? Date.parse(started.started_at) : NaN;
  const serverSeconds = (Date.now() - startedAt) / 1000;
  const ranked =
    !assisted && Number.isFinite(serverSeconds) && seconds <= serverSeconds + CLOCK_SLACK_SECONDS;

  // record_solve is server-only and keeps the first solve of a puzzle.
  const { data: stats, error: rpcError } = await service.rpc('record_solve', {
    p_user_id: user.id,
    p_puzzle_id: puzzle.id,
    p_seconds: seconds,
    p_assisted: assisted === true,
    p_ranked: ranked,
    p_daily: isDaily,
  });
  if (rpcError) {
    console.error('[complete] record_solve failed:', rpcError.message);
    return NextResponse.json({ error: "Couldn't save your solve. Try again." }, { status: 500 });
  }

  // PostgREST wraps composite-type returns in an array even for single-row functions
  const row = (Array.isArray(stats) ? stats[0] : stats) as {
    current_streak: number | null;
    best_seconds: number | null;
    last_solved_date: string | null;
  } | null;

  const { data: solvedRow } = await service
    .from('progress')
    .select('duration_seconds')
    .eq('user_id', user.id)
    .eq('puzzle_id', puzzle.id)
    .single();
  const solved = solvedRow;

  return NextResponse.json({
    streak: isDaily ? liveStreak(row?.current_streak, row?.last_solved_date, today) : null,
    best: isDaily ? (row?.best_seconds ?? null) : null,
    // The recorded time: the first solve's, if this puzzle was solved before.
    seconds: solved?.duration_seconds ?? seconds,
    ranked,
    rank: null,
  });
}

const Cells = z.array(z.number());
const KakuroCells = z.array(z.array(z.number().nullable()));
const AnswerString = z.union([
  z.string(),
  z.object({ answer: z.string() }).transform((s) => s.answer),
]);
const BridgesSubmission = z.array(z.object({ a: z.number(), b: z.number(), count: z.number() }));
const BridgesData = z.object({
  islands: z.array(z.object({ id: z.number(), x: z.number(), y: z.number(), count: z.number() })),
});

/** Checks a submission against the stored solution. Malformed input is simply wrong. */
function validateSubmission(
  game: string,
  submission: unknown,
  solution: unknown,
  puzzleData: unknown,
): boolean {
  if (game === 'sudoku' || game === 'nonogram' || game === 'nonomini') {
    const cells = Cells.safeParse(submission);
    const answer = AnswerString.safeParse(solution);
    if (!cells.success || !answer.success || !answer.data) return false;
    return game === 'sudoku'
      ? sudokuCheckWin(cells.data, answer.data)
      : nonogramCheckWin(cells.data, answer.data);
  }

  if (game === 'kakuro') {
    const cells = KakuroCells.safeParse(submission);
    const answer = z.object({ answer: KakuroCells }).safeParse(solution);
    if (!cells.success || !answer.success) return false;
    return kakuroCheckWin(cells.data, answer.data.answer);
  }

  if (game === 'bridges') {
    const bridges = BridgesSubmission.safeParse(submission);
    const data = BridgesData.safeParse(puzzleData);
    if (!bridges.success || !data.success) return false;
    return bridgesCheckWin(bridges.data, data.data.islands);
  }

  return false;
}
