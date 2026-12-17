import { ImageResponse } from 'next/og';

export const alt = 'Capygames — daily logic puzzles';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OG() {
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
        Daily · Puzzle
      </div>
      <div style={{ fontSize: 92, fontWeight: 700, marginTop: 18, lineHeight: 1.05 }}>
        Daily logic puzzles.
      </div>
      <div style={{ fontSize: 38, marginTop: 28, color: '#6E665B' }}>
        Nonogram · Nonomini · Sudoku · Bridges · Kakuro
      </div>
      <div style={{ display: 'flex', fontSize: 48, fontWeight: 700, marginTop: 60 }}>
        Capy<span style={{ color: '#D38D1B' }}>games</span>
      </div>
    </div>,
    size,
  );
}
