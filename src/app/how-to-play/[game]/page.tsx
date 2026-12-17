import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import styles from '@/components/content.module.css';
import { JsonLd } from '@/components/json-ld';
import { SiteHeader } from '@/components/site-header';
import { GUIDES } from '@/lib/guides';
import { createMetadata } from '@/lib/metadata';
import { GAMES } from '@/lib/rules';
import { getViewer } from '@/server/viewer';
import { siteConfig } from '@/site.config';

interface Props {
  params: Promise<{ game: string }>;
}

export function generateStaticParams() {
  return GAMES.map((g) => ({ game: g.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { game } = await params;
  const guide = GUIDES[game];
  if (!guide) return {};
  return createMetadata({
    title: guide.title,
    description: guide.intro.slice(0, 158),
    path: `/how-to-play/${game}`,
  });
}

export default async function GuidePage({ params }: Props) {
  const { game } = await params;
  const guide = GUIDES[game];
  const meta = GAMES.find((g) => g.id === game);
  if (!guide || !meta) notFound();
  const viewer = await getViewer();
  const others = GAMES.filter((g) => g.id !== game);

  return (
    <main className={styles.main}>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: siteConfig.name, item: siteConfig.url },
            {
              '@type': 'ListItem',
              position: 2,
              name: `How to play ${meta.name}`,
              item: `${siteConfig.url}/how-to-play/${game}`,
            },
          ],
        }}
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: guide.faq.map(([q, a]) => ({
            '@type': 'Question',
            name: q,
            acceptedAnswer: { '@type': 'Answer', text: a },
          })),
        }}
      />
      <SiteHeader viewer={viewer} />
      <p className={styles.eyebrow}>Guide · {meta.jp}</p>
      <h1 className={styles.h1}>{guide.h1}</h1>
      <p className={styles.lede}>{guide.intro}</p>
      <Link href={`/play/${game}`} className={styles.btn}>
        Play today&apos;s {meta.name} →
      </Link>

      <div className={styles.prose}>
        <h2>Rules</h2>
        <ol>
          {guide.rules.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ol>

        <h2>Tips for solving faster</h2>
        <ul>
          {guide.tips.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>

        <h2>FAQ</h2>
        {guide.faq.map(([q, a]) => (
          <div key={q}>
            <h3>{q}</h3>
            <p>{a}</p>
          </div>
        ))}

        <h2>More daily puzzles</h2>
        <ul>
          {others.map((g) => (
            <li key={g.id}>
              <Link href={`/how-to-play/${g.id}`}>How to play {g.name}</Link>: {g.desc}
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
