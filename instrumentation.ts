// Runs once when a server instance starts.
//
// Previews use their own Supabase project, and Vercel Cron only runs in
// production, so a preview fills in the puzzles around today itself.
// Production keeps using the cron.

export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.VERCEL_ENV !== "preview") return;
  const { SUPABASE_URL, PRODUCTION_PROJECT_REF, supabaseServiceRoleKey } = await import("@/lib/supabase/env");
  // A preview still pointed at the production project must not write to it.
  if (!supabaseServiceRoleKey() || !SUPABASE_URL || SUPABASE_URL.includes(PRODUCTION_PROJECT_REF)) return;

  const [{ createServiceClient }, { ensurePuzzles }, { todayUTC, addDays }] = await Promise.all([
    import("@/lib/supabase/service"),
    import("@/lib/puzzles/catalog"),
    import("@/lib/daily"),
  ]);
  try {
    // Two weeks back for the archive, two weeks ahead to cover every time zone.
    const { inserted } = await ensurePuzzles(createServiceClient(), addDays(todayUTC(), -14), 29);
    if (inserted) console.log(`[preview] inserted ${inserted} puzzles`);
  } catch (e) {
    console.error("[preview] puzzle top-up failed", (e as Error).message);
  }
}
