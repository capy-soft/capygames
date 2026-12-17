import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { TimeZoneSync } from '@/components/time-zone-sync';
import { dailyNumber } from '@/lib/daily';
import { createMetadata } from '@/lib/metadata';
import { GAMES, RULES } from '@/lib/rules';
import { getToday } from '@/lib/today';
import { loadGameView } from '@/server/puzzles';
import { getViewer } from '@/server/viewer';

import { GamePage } from './game-page';
import { NoPuzzle } from './no-puzzle';

interface Props {
  params: Promise<{ game: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { game } = await params;
  const g = GAMES.find((x) => x.id === game);
  if (!g) return {};
  return createMetadata({
    title: `Daily ${g.name} — Today's Puzzle`,
    description: `Today's ${g.name} on Capygames. ${g.desc} A new one every day.`,
    path: `/play/${g.id}`,
  });
}

export default async function PlayPage({ params }: Props) {
  const { game } = await params;
  const gameMeta = GAMES.find((g) => g.id === game);
  if (!gameMeta) notFound();

  const today = await getToday();
  const viewer = await getViewer();
  const view = await loadGameView(game, today, today, viewer);
  if (!view) return <NoPuzzle gameName={gameMeta.name} />;

  return (
    <>
      <TimeZoneSync today={today} />
      <GamePage
        game={game}
        gameName={gameMeta.name}
        gameJp={gameMeta.jp}
        glyph={gameMeta.glyph}
        rule={RULES[game] ?? ''}
        dailyNumber={dailyNumber(game, today)}
        tier={viewer.tier}
        isArchive={false}
        {...view}
      />
    </>
  );
}
