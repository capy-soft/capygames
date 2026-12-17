import { ImageResponse } from 'next/og';

import { GAMES } from '@/lib/rules';

export const alt = "Today's puzzle on Capygames";
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OG({ params }: { params: Promise<{ game: string }> }) {
  const { game } = await params;
  const g = GAMES.find((x) => x.id === game);
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        padding: 90,
        background: '#F5F3EE',
        color: '#241E18',
      }}
    >
      <div
        style={{
          fontSize: 34,
          letterSpacing: 8,
          textTransform: 'uppercase',
          color: '#D38D1B',
          fontWeight: 700,
        }}
      >
        Daily puzzle
      </div>
      <div style={{ fontSize: 120, fontWeight: 700, marginTop: 14 }}>{g?.name ?? 'Capygames'}</div>
      <div style={{ fontSize: 40, marginTop: 20, color: '#6E665B', maxWidth: 950 }}>
        {g?.desc ?? ''}
      </div>
      <div style={{ display: 'flex', fontSize: 48, fontWeight: 700, marginTop: 60 }}>
        Capy<span style={{ color: '#D38D1B' }}>games</span>
      </div>
    </div>,
    size,
  );
}
