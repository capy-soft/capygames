import { siteUrl } from '@/env';
import { GAMES } from '@/lib/rules';
import type { OrganizationType } from '@/lib/structured-data';

export interface NavItem {
  label: string;
  href: string;
}

export interface PostalAddress {
  streetAddress: string;
  addressLocality: string;
  addressRegion: string;
  postalCode: string;
  addressCountry: string;
}

export interface SiteConfig {
  name: string;
  /** Registered business name, if it differs from the trading name. */
  legalName?: string;
  description: string;
  url: string;
  /** BCP 47 language tag for <html lang>, and the Open Graph locale. */
  language: string;
  ogLocale: string;
  nav: NavItem[];
  cta: NavItem;
  footerNav: NavItem[];
  contact: {
    email?: string;
    phone?: string;
    address?: PostalAddress;
  };
  socials: NavItem[];
  /** Most specific schema.org type for the business. */
  organizationType: OrganizationType;
  seo: {
    keywords: string[];
    googleSiteVerification?: string;
  };
  /**
   * Every indexable route. It drives sitemap.xml, and the sitemap drives the
   * end-to-end crawl, so a page that is missing here is also untested.
   */
  routes: string[];
}

export const siteConfig: SiteConfig = {
  name: 'Capygames',
  description:
    'Daily Nonogram, Sudoku, Kakuro, Bridges and Nonomini puzzles. Play in your browser and track your times and streaks.',
  url: siteUrl,
  language: 'en',
  ogLocale: 'en_US',
  nav: [
    { label: 'Today', href: '/' },
    { label: 'Archive', href: '/archive' },
    { label: 'How to play', href: '/how-to-play/nonogram' },
    { label: 'Premium', href: '/premium' },
  ],
  cta: { label: 'Sign up', href: '/signup' },
  footerNav: [],
  contact: {},
  socials: [],
  organizationType: 'Organization',
  seo: {
    keywords: [
      'daily nonogram',
      'daily sudoku',
      'kakuro online',
      'hashiwokakero',
      'bridges puzzle',
      'picross',
      'daily puzzle',
      'logic puzzles',
      'free puzzle games',
    ],
  },
  routes: [
    '/',
    ...GAMES.map((g) => `/play/${g.id}`),
    ...GAMES.map((g) => `/how-to-play/${g.id}`),
    '/archive',
    '/premium',
    '/signup',
  ],
};
