import { createServiceClient } from "@/lib/supabase/service";
import { getViewer, canPlayDate } from "@/lib/viewer";
import { trackServer } from "@/lib/analytics-server";
import { checkWin as sudokuCheckWin } from "@/lib/games/sudoku";
import { checkWin as nonogramCheckWin } from "@/lib/games/nonogram";
import { checkWin as kakuroCheckWin } from "@/lib/games/kakuro";
import { checkWin as bridgesCheckWin, Island } from "@/lib/games/bridges";
import { getToday } from "@/lib/today";
import { liveStreak } from "@/lib/streak";
import { NextResponse } from "next/server";

const MIN_SECONDS = 3; // sub-human floor
// Allowance for request latency and clock rounding when comparing the
// browser's timer with the server's start time.
const CLOCK_SLACK_SECONDS = 5;

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const { game, date, clientSeconds, submission, assisted } = (body ?? {}) as {
    game?: string;
    date?: string;
    clientSeconds?: number;
    submission?: unknown;
    assisted?: boolean;
  };

  if (typeof game !== "string") {
    return NextResponse.json({ error: "Invalid game" }, { status: 400 });
  }
  if (typeof clientSeconds !== "number" || !Number.isFinite(clientSeconds) || clientSeconds < MIN_SECONDS) {
    return NextResponse.json({ error: "Invalid time" }, { status: 400 });
  }
  const seconds = Math.round(clientSeconds);

  const today = await getToday();
  const playDate = date ?? today;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(playDate)) {
    return NextResponse.json({ error: "Invalid date" }, { status: 400 });
  }

  // Past puzzles are a Premium feature; today's is open to everyone.
  const viewer = await getViewer();
  if (!canPlayDate(viewer.tier, playDate, today)) {
    await trackServer("archive_blocked", { game, tier: viewer.tier, via: "complete" });
    return NextResponse.json({ error: "Premium required" }, { status: 403 });
  }

  // Load puzzle + solution via service role (solution never goes to client)
  const service = createServiceClient();
  const { data: puzzle, error } = await service
    .from("puzzles")
    .select("id, game, play_date, solution, data")
    .eq("game", game)
    .eq("play_date", playDate)
    .single();

  if (error || !puzzle) {
    return NextResponse.json({ error: "Puzzle not found" }, { status: 404 });
  }

  const valid = validateSubmission(game, submission, puzzle.solution, puzzle.data);
  if (!valid) {
    await trackServer("solve_rejected", { game });
    return NextResponse.json({ error: "Incorrect solution" }, { status: 400 });
  }

  const { user, tier } = viewer;
  const isDaily = playDate === today;
  await trackServer("solve_recorded", { game, tier, archive: !isDaily });

  if (!user) {
    // Guest mode: just return success, no persistence
    return NextResponse.json({ streak: 0, best: null, rank: null });
  }

  // A time is ranked only if the server saw the puzzle start (/api/start) and
  // the browser's active time fits inside the wall time since then.
  const { data: started } = await service
    .from("progress")
    .select("started_at")
    .eq("user_id", user.id)
    .eq("puzzle_id", puzzle.id)
    .maybeSingle();
  const startedAt = started?.started_at ? Date.parse(started.started_at as string) : NaN;
  const serverSeconds = (Date.now() - startedAt) / 1000;
  const ranked = !assisted && Number.isFinite(serverSeconds) && seconds <= serverSeconds + CLOCK_SLACK_SECONDS;

  // record_solve is server-only and keeps the first solve of a puzzle.
  const { data: stats, error: rpcError } = await service.rpc("record_solve", {
    p_user_id: user.id,
    p_puzzle_id: puzzle.id,
    p_seconds: seconds,
    p_assisted: assisted === true,
    p_ranked: ranked,
    p_daily: isDaily,
  });
  if (rpcError) {
    console.error("[complete] record_solve failed:", rpcError.message);
    return NextResponse.json({ error: "Couldn't save your solve. Try again." }, { status: 500 });
  }

  // PostgREST wraps composite-type returns in an array even for single-row functions
  const row = (Array.isArray(stats) ? stats[0] : stats) as
    | { current_streak: number | null; best_seconds: number | null; last_solved_date: string | null }
    | null;

  const { data: solved } = await service
    .from("progress")
    .select("duration_seconds")
    .eq("user_id", user.id)
    .eq("puzzle_id", puzzle.id)
    .single();

  return NextResponse.json({
    streak: isDaily ? liveStreak(row?.current_streak, row?.last_solved_date, today) : null,
    best: isDaily ? (row?.best_seconds ?? null) : null,
    // The recorded time: the first solve's, if this puzzle was solved before.
    seconds: solved?.duration_seconds ?? seconds,
    ranked,
    rank: null,
  });
}

function validateSubmission(
  game: string,
  submission: unknown,
  solution: unknown,
  puzzleData?: unknown
): boolean {
  const sol = solution as Record<string, string>;

  if (game === "sudoku") {
    if (!Array.isArray(submission)) return false;
    const answer = typeof solution === "string" ? solution : sol?.answer;
    if (!answer) return false;
    return sudokuCheckWin(submission as number[], answer);
  }

  if (game === "nonogram" || game === "nonomini") {
    if (!Array.isArray(submission)) return false;
    if (!sol?.answer) return false;
    return nonogramCheckWin(submission as number[], sol.answer);
  }

  if (game === "kakuro") {
    if (!Array.isArray(submission)) return false;
    const answer = (solution as { answer?: (number | null)[][] })?.answer;
    if (!answer) return false;
    return kakuroCheckWin(submission as (number | null)[][], answer);
  }

  if (game === "bridges") {
    const islands = (puzzleData as { islands?: Island[] } | null)?.islands;
    if (!islands) return false;
    return bridgesCheckWin(
      submission as { a: number; b: number; count: number }[],
      islands
    );
  }

  return false;
}
