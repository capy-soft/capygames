import './globals.css';

import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import type { Metadata, Viewport } from 'next';
import { Zen_Kaku_Gothic_New, Zen_Maru_Gothic } from 'next/font/google';

import { JsonLd } from '@/components/json-ld';
import { deploymentEnv } from '@/env';
import { brand } from '@/lib/brand';
import { organizationJsonLd, websiteJsonLd } from '@/lib/structured-data';
import { siteConfig } from '@/site.config';

import manifest from '../../.capy/site.json';

// Both faces ship hundreds of unicode-range slices for Japanese, and preloading
// fetches every one of them (about 5 MB). Without it the browser downloads only
// the slices a page actually uses.
const zenMaru = Zen_Maru_Gothic({
  weight: ['500', '700'],
  subsets: ['latin'],
  variable: '--maru',
  display: 'swap',
  preload: false,
});

const zenKaku = Zen_Kaku_Gothic_New({
  weight: ['400', '500', '700'],
  subsets: ['latin'],
  variable: '--kaku',
  display: 'swap',
  preload: false,
});

// Applies the stored theme before first paint, so dark mode never flashes light.
const themeScript = `try{var t=localStorage.getItem('capygames-theme');if(t==='dark'||t==='light')document.documentElement.setAttribute('data-theme',t);}catch(e){}`;

// Web Analytics and Speed Insights each render only when .capy/site.json says
// the project has it, and only on Vercel, where the collection endpoints exist.
const onVercel = deploymentEnv !== 'development';
const { webAnalytics, speedInsights } = manifest.vercel;

// No canonical here: it would be inherited by every page. Pages set their own
// through createMetadata().
export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: 'Capygames — Daily Nonogram, Sudoku, Kakuro & Bridges Puzzles',
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  authors: [{ name: 'Capysoft' }],
  keywords: siteConfig.seo.keywords,
  icons: {
    icon: [{ url: '/favicon.svg', type: 'image/svg+xml' }],
    shortcut: '/favicon.svg',
  },
  ...(siteConfig.seo.googleSiteVerification
    ? { verification: { google: siteConfig.seo.googleSiteVerification } }
    : {}),
  // Previews and local builds must never be indexed.
  ...(deploymentEnv === 'production' ? {} : { robots: { index: false, follow: false } }),
};

export const viewport: Viewport = {
  themeColor: brand.primary,
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang={siteConfig.language}
      className={`${zenMaru.variable} ${zenKaku.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        {children}
        <JsonLd data={organizationJsonLd()} />
        <JsonLd data={websiteJsonLd()} />
        {onVercel && webAnalytics ? <Analytics /> : null}
        {onVercel && speedInsights ? <SpeedInsights /> : null}
      </body>
    </html>
  );
}
