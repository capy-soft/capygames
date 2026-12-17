import type { APIRequestContext } from '@playwright/test';

/**
 * Paths listed in /sitemap.xml. The sitemap is built from `siteConfig.routes`,
 * so the crawl covers every page the site declares. The locs point at the
 * production origin; only the path is kept, so the same list works against
 * localhost, previews and production.
 */
export async function getSitemapPaths(request: APIRequestContext, limit = 50): Promise<string[]> {
  const response = await request.get('/sitemap.xml');
  if (!response.ok()) {
    throw new Error(`/sitemap.xml returned ${response.status()}`);
  }

  const xml = await response.text();
  const paths = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)]
    .map((match) => match[1])
    .filter((loc): loc is string => Boolean(loc))
    .map((loc) => new URL(loc).pathname);

  return [...new Set(paths)].slice(0, limit);
}
