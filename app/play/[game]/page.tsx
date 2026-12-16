import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GAMES, RULES } from "@/lib/rules";
import { todayUTC, dailyNumber } from "@/lib/daily";
import { getViewer } from "@/lib/viewer";
import { loadGameView } from "@/lib/puzzles/load";
import GamePage from "./GamePage";
import NoPuzzle from "./NoPuzzle";

interface Props {
  params: Promise<{ game: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { game } = await params;
  const g = GAMES.find((x) => x.id === game);
  if (!g) return {};
  return {
    title: `${g.name} — Free Daily ${g.name} Puzzle`,
    description: `Play today's free ${g.name} puzzle online. ${g.desc} A new ${g.name} every day on Capygames — no download, no ads.`,
    alternates: { canonical: `/play/${g.id}` },
  };
}

export default async function PlayPage({ params }: Props) {
  const { game } = await params;
  const gameMeta = GAMES.find((g) => g.id === game);
  if (!gameMeta) notFound();

  const today = todayUTC();
  const viewer = await getViewer();
  const view = await loadGameView(game, today, viewer);
  if (!view) return <NoPuzzle gameName={gameMeta.name} />;

  return (
    <GamePage
      game={game}
      gameName={gameMeta.name}
      gameJp={gameMeta.jp}
      glyph={gameMeta.glyph}
      rule={RULES[game] ?? ""}
      dailyNumber={dailyNumber(game, today)}
      tier={viewer.tier}
      isArchive={false}
      {...view}
    />
  );
}
