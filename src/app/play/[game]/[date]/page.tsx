import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { ArchiveLocked } from '@/components/archive-locked';
import { TimeZoneSync } from '@/components/time-zone-sync';
import { dailyNumber } from '@/lib/daily';
import { GAMES, RULES } from '@/lib/rules';
import { getToday } from '@/lib/today';
import { canPlayDate } from '@/lib/viewer';
import { loadGameView } from '@/server/puzzles';
import { getViewer } from '@/server/viewer';

import { GamePage } from '../game-page';
import { NoPuzzle } from '../no-puzzle';

interface Props {
  params: Promise<{ game: string; date: string }>;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { game, date } = await params;
  const g = GAMES.find((x) => x.id === game);
  if (!g || !DATE_RE.test(date)) return {};
  return {
    title: `${g.name} #${dailyNumber(game, date)} · ${date}`,
    description: `The ${g.name} puzzle from ${date}. Replay past daily puzzles with Capygames Premium.`,
    // One indexable URL per game; archive days are for members.
    robots: { index: false, follow: true },
  };
}

export default async function ArchivePlayPage({ params }: Props) {
  const { game, date } = await params;
  const gameMeta = GAMES.find((g) => g.id === game);
  if (!gameMeta || !DATE_RE.test(date) || Number.isNaN(Date.parse(date))) notFound();

  const today = await getToday();
  if (date === today) redirect(`/play/${game}`);
  if (date > today) notFound();

  const viewer = await getViewer();
  if (!canPlayDate(viewer.tier, date, today)) {
    return (
      <ArchiveLocked
        tier={viewer.tier}
        gameName={gameMeta.name}
        date={date}
        returnTo={`/play/${game}/${date}`}
      />
    );
  }

  const view = await loadGameView(game, date, today, viewer);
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
        dailyNumber={dailyNumber(game, date)}
        tier={viewer.tier}
        isArchive
        {...view}
      />
    </>
  );
}
