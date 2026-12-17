import { liveStreak } from '@/lib/streak';
import type { Viewer } from '@/lib/viewer';
import { createServiceClient } from '@/server/supabase-service';

export interface GameView {
  puzzleId: number;
  puzzleData: Record<string, unknown>;
  playDate: string;
  streak: number;
  bestSeconds: number | null;
  initialStatus: 'new' | 'in_progress' | 'solved';
  solvedSeconds: number | null;
  solvedAnswer: string | null;
}

/** Load one game's puzzle for a date plus the viewer's progress on it. `today` is the viewer's local date. */
export async function loadGameView(
  game: string,
  date: string,
  today: string,
  viewer: Viewer,
): Promise<GameView | null> {
  // Solution is only sent to the client when this user has already solved it.
  const { data: puzzle } = await createServiceClient()
    .from('puzzles')
    .select('id, data, play_date, solution')
    .eq('game', game)
    .eq('play_date', date)
    .maybeSingle();
  if (!puzzle) return null;

  const view: GameView = {
    puzzleId: puzzle.id,
    puzzleData: puzzle.data as Record<string, unknown>,
    playDate: puzzle.play_date,
    streak: 0,
    bestSeconds: null,
    initialStatus: 'new',
    solvedSeconds: null,
    solvedAnswer: null,
  };

  const { user, supabase } = viewer;
  if (!user) return view;

  const [{ data: stats, error: statsError }, { data: progress, error: progressError }] =
    await Promise.all([
      supabase
        .from('stats')
        .select('current_streak, best_seconds, last_solved_date')
        .eq('user_id', user.id)
        .eq('game', game)
        .maybeSingle(),
      supabase
        .from('progress')
        .select('status, duration_seconds, assisted')
        .eq('user_id', user.id)
        .eq('puzzle_id', puzzle.id)
        .maybeSingle(),
    ]);
  if (statsError) console.error('[loadGameView] stats query error:', statsError.message);
  if (progressError) console.error('[loadGameView] progress query error:', progressError.message);

  if (progress) {
    view.initialStatus = progress.status as GameView['initialStatus'];
    if (progress.status === 'solved') {
      view.solvedSeconds = progress.duration_seconds ?? null;
      const ans = (puzzle.solution as { answer?: unknown } | null)?.answer;
      if (ans != null) view.solvedAnswer = typeof ans === 'string' ? ans : JSON.stringify(ans);
    }
  }

  if (stats) {
    view.streak = liveStreak(stats.current_streak, stats.last_solved_date, today);
    view.bestSeconds = stats.best_seconds ?? null;
  }

  return view;
}
