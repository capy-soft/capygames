import type { MetadataRoute } from 'next';

import { siteConfig } from '@/site.config';

/** Today's puzzles and the archive change daily; guides and plans rarely do. */
function frequencyOf(route: string): MetadataRoute.Sitemap[number]['changeFrequency'] {
  if (route === '/' || route === '/archive' || route.startsWith('/play/')) return 'daily';
  if (route === '/signup') return 'yearly';
  return 'monthly';
}

function priorityOf(route: string): number {
  if (route === '/') return 1;
  if (route.startsWith('/play/')) return 0.9;
  if (route.startsWith('/how-to-play/')) return 0.7;
  if (route === '/archive') return 0.6;
  if (route === '/premium') return 0.5;
  return 0.3;
}

export default function sitemap(): MetadataRoute.Sitemap {
  return siteConfig.routes.map((route) => ({
    url: new URL(route, siteConfig.url).toString(),
    changeFrequency: frequencyOf(route),
    priority: priorityOf(route),
  }));
}
