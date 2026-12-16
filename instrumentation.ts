// Runs once when a server instance starts.
//
// Each pull request gets its own Supabase preview branch, which starts with the
// schema but no puzzles, and Vercel Cron only runs in production. So a preview
// fills in the puzzles around today itself. Production keeps using the cron.

// The production project. A preview still pointed at it (before the Supabase
// integration has set the branch's variables) must not write to it.
const PRODUCTION_PROJECT_REF = "ughgryiolpyfifnxgzem";

export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.VERCEL_ENV !== "preview") return;
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return;
  if (process.env.NEXT_PUBLIC_SUPABASE_URL?.includes(PRODUCTION_PROJECT_REF)) return;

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
