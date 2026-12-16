import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";
import { ensurePuzzles } from "@/lib/puzzles/catalog";
import { todayUTC } from "@/lib/daily";

// Vercel Cron calls this daily (see vercel.json) with `Authorization: Bearer $CRON_SECRET`.
// Keeps a 60-day buffer of puzzles so the site never runs dry again.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const result = await ensurePuzzles(createServiceClient(), todayUTC(), 60);
    return NextResponse.json({ ok: true, ...result });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
