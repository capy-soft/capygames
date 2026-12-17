// Runs once when a server instance starts.
//
// Previews use their own Supabase project, and Vercel Cron only runs in
// production, so a preview fills in the puzzles around today itself.
// Production keeps using the cron.

export async function register() {
  const { serverEnv, supabaseServiceRoleKey } = await import('@/env.server');
  if (serverEnv.NEXT_RUNTIME !== 'nodejs' || serverEnv.VERCEL_ENV !== 'preview') return;
  const [{ supabaseUrl }, { PRODUCTION_PROJECT_REF }] = await Promise.all([
    import('@/env'),
    import('@/lib/supabase/project'),
  ]);
  // A preview still pointed at the production project must not write to it.
  if (!supabaseServiceRoleKey || !supabaseUrl || supabaseUrl.includes(PRODUCTION_PROJECT_REF)) {
    return;
  }

  const [{ createServiceClient }, { ensurePuzzles }, { todayUTC, addDays }] = await Promise.all([
    import('@/server/supabase-service'),
    import('@/lib/puzzles/catalog'),
    import('@/lib/daily'),
  ]);
  try {
    // Two weeks back for the archive, two weeks ahead to cover every time zone.
    const { inserted } = await ensurePuzzles(createServiceClient(), addDays(todayUTC(), -14), 29);
    if (inserted) console.log(`[preview] inserted ${inserted} puzzles`);
  } catch (e) {
    console.error('[preview] puzzle top-up failed', (e as Error).message);
  }
}
