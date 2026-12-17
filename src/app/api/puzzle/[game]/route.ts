import { NextResponse } from 'next/server';

import { getToday } from '@/lib/today';
import { canPlayDate } from '@/lib/viewer';
import { createServiceClient } from '@/server/supabase-service';
import { getViewer } from '@/server/viewer';

// GET /api/puzzle/:game[?date=YYYY-MM-DD] — past dates need Premium.
export async function GET(request: Request, { params }: { params: Promise<{ game: string }> }) {
  const { game } = await params;
  const today = await getToday();
  const date = new URL(request.url).searchParams.get('date') ?? today;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: 'Invalid date' }, { status: 400 });
  }
  if (date !== today) {
    const { tier } = await getViewer();
    if (!canPlayDate(tier, date, today)) {
      return NextResponse.json({ error: 'Premium required' }, { status: 403 });
    }
  }

  const { data, error } = await createServiceClient()
    .from('puzzles')
    .select('id, game, play_date, difficulty, data')
    .eq('game', game)
    .eq('play_date', date)
    .single();

  if (error) {
    return NextResponse.json({ error: 'No puzzle found for that day' }, { status: 404 });
  }

  return NextResponse.json(data);
}
