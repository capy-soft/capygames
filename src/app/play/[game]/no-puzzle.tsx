import Link from 'next/link';

export function NoPuzzle({ gameName }: { gameName: string }) {
  return (
    <main style={{ padding: '4rem 1.5rem', textAlign: 'center', fontFamily: 'var(--kaku)' }}>
      <p>No {gameName} puzzle for this day.</p>
      <p style={{ marginTop: '1rem' }}>
        <Link href="/">Back to today&apos;s puzzles</Link>
      </p>
    </main>
  );
}
