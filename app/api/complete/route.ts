import { createServiceClient } from "@/lib/supabase/service";
import { getViewer, canPlayDate } from "@/lib/viewer";
import { trackServer } from "@/lib/analytics-server";
import { checkWin as sudokuCheckWin } from "@/lib/games/sudoku";
import { checkWin as nonogramCheckWin } from "@/lib/games/nonogram";
import { checkWin as kakuroCheckWin } from "@/lib/games/kakuro";
import { checkWin as bridgesCheckWin, Island } from "@/lib/games/bridges";
import { todayUTC } from "@/lib/daily";
import { NextResponse } from "next/server";

const MIN_SECONDS = 3; // sub-human floor

export async function POST(request: Request) {
  const body = await request.json();
  const { game, date, clientSeconds, submission, assisted } = body as {
    game: string;
    date?: string;
    clientSeconds: number;
    submission: unknown;
    assisted: boolean;
  };

  if (typeof clientSeconds !== "number" || clientSeconds < MIN_SECONDS) {
    return NextResponse.json({ error: "Invalid time" }, { status: 400 });
  }

  const today = todayUTC();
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

  const { user, supabase: userClient, tier } = viewer;
  const isToday = playDate === today;
  await trackServer("solve_recorded", { game, tier, archive: !isToday });

  if (!user) {
    // Guest mode: just return success, no persistence
    return NextResponse.json({ streak: 0, best: null, rank: null });
  }

  if (isToday) {
    // record_solve handles progress + streak + best atomically
    const { data: stats, error: rpcError } = await userClient.rpc("record_solve", {
      p_puzzle_id: puzzle.id,
      p_seconds: clientSeconds,
      p_assisted: assisted ?? false,
    });

    if (rpcError) {
      return NextResponse.json({ error: rpcError.message }, { status: 500 });
    }

    // PostgREST wraps composite-type returns in an array even for single-row functions
    const statsRow = Array.isArray(stats) ? stats[0] : stats;

    // Direct DB read as definitive fallback — guards against null-wrapped RPC returns
    const { data: freshStats } = await userClient
      .from("stats")
      .select("current_streak, best_seconds")
      .eq("user_id", user.id)
      .eq("game", puzzle.game)
      .single();

    return NextResponse.json({
      streak: freshStats?.current_streak ?? statsRow?.current_streak ?? 0,
      best: freshStats?.best_seconds ?? statsRow?.best_seconds ?? null,
      rank: null,
    });
  }

  // Archive solve: record progress only, no streak/best update
  const { error: upErr } = await userClient.from("progress").upsert(
    {
      user_id: user.id,
      puzzle_id: puzzle.id,
      status: "solved",
      duration_seconds: clientSeconds,
      completed_at: new Date().toISOString(),
      assisted: assisted ?? false,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,puzzle_id" },
  );
  if (upErr) return NextResponse.json({ error: upErr.message }, { status: 500 });

  return NextResponse.json({ streak: null, best: null, rank: null });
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
