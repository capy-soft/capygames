import { NextResponse } from 'next/server';

import { getToday } from '@/lib/today';
import { canPlayDate } from '@/lib/viewer';
import { createServiceClient } from '@/server/supabase-service';
import { getViewer } from '@/server/viewer';

// POST { game, date } when a signed-in player opens a puzzle's board. The
// server's start time is what /api/complete checks a ranked time against.
export async function POST(request: Request) {
  const { game, date } = ((await request.json().catch(() => null)) ?? {}) as {
    game?: string;
    date?: string;
  };
  if (typeof game !== 'string' || typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: 'Invalid puzzle' }, { status: 400 });
  }

  const viewer = await getViewer();
  if (!viewer.user) return NextResponse.json({ ok: true }); // guests aren't timed by the server
  if (!canPlayDate(viewer.tier, date, await getToday())) {
    return NextResponse.json({ error: 'Premium required' }, { status: 403 });
  }

  const service = createServiceClient();
  const { data: puzzle } = await service
    .from('puzzles')
    .select('id')
    .eq('game', game)
    .eq('play_date', date)
    .maybeSingle();
  if (!puzzle) return NextResponse.json({ error: 'Puzzle not found' }, { status: 404 });

  const { error } = await service.rpc('start_puzzle', {
    p_user_id: viewer.user.id,
    p_puzzle_id: puzzle.id,
  });
  if (error) {
    console.error('[start] start_puzzle failed:', error.message);
    return NextResponse.json({ error: "Couldn't start" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
