import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { isTodaySomewhere } from "@/lib/daily";
import { NextResponse } from "next/server";

interface GuestEntry {
  status: string;
  duration_seconds: number | null;
}

// After sign-up or sign-in, carry over today's guest progress from this
// browser. Guest solves keep the streak going but are never ranked: the
// server didn't see them start or check their answers.
export async function POST(req: Request) {
  const { date, progress } = ((await req.json().catch(() => null)) ?? {}) as {
    date?: string;
    progress?: Record<string, GuestEntry>;
  };

  if (typeof date !== "string" || !progress || typeof progress !== "object") {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }
  // Only a day that is still "today" for someone: no back-filling old streaks.
  if (!isTodaySomewhere(date)) return NextResponse.json({ ok: true, migrated: 0 });

  const userClient = await createClient();
  const { data: { user } } = await userClient.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const service = createServiceClient();
  const { data: puzzles } = await service.from("puzzles").select("id, game").eq("play_date", date);
  if (!puzzles?.length) return NextResponse.json({ ok: true, migrated: 0 });

  let migrated = 0;
  for (const [game, prog] of Object.entries(progress)) {
    const puzzle = puzzles.find((p) => p.game === game);
    if (!puzzle || !prog) continue;

    if (prog.status === "solved" && typeof prog.duration_seconds === "number" && prog.duration_seconds >= 1) {
      // record_solve leaves an existing solve untouched.
      const { error } = await service.rpc("record_solve", {
        p_user_id: user.id,
        p_puzzle_id: puzzle.id,
        p_seconds: Math.round(prog.duration_seconds),
        p_assisted: false,
        p_ranked: false,
        p_daily: true,
      });
      if (!error) migrated++;
    } else if (prog.status === "in_progress") {
      // Mark it started; the server clock starts now, so a later solve is
      // ranked only if the carried-over guest time still fits.
      const { error } = await service.rpc("start_puzzle", { p_user_id: user.id, p_puzzle_id: puzzle.id });
      if (!error) migrated++;
    }
  }

  return NextResponse.json({ ok: true, migrated });
}
