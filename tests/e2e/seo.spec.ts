import { expect, test } from '@playwright/test';

import { getSitemapPaths } from './sitemap';

/**
 * EXPECT_INDEXABLE is set by the capy-web validate script: `1` against
 * production, `0` against previews. Unset (local runs) skips the check.
 */
const expectIndexable = process.env.EXPECT_INDEXABLE;

test('robots.txt matches the environment', async ({ request }) => {
  const response = await request.get('/robots.txt');
  expect(response.status()).toBe(200);
  const robots = await response.text();

  if (expectIndexable === '1') {
    expect(robots).toMatch(/Allow: \//);
    expect(robots).toMatch(/Sitemap: https:\/\//);
  }
  if (expectIndexable === '0') {
    expect(robots).toMatch(/Disallow: \//);
  }
});

test('pages carry social and structured metadata', async ({ page, request }) => {
  const paths = await getSitemapPaths(request);
  const titles = new Map<string, string>();
  const descriptions = new Map<string, string>();

  for (const path of paths) {
    await test.step(path, async () => {
      await page.goto(path);

      for (const property of ['og:title', 'og:description', 'og:image', 'og:url']) {
        await expect(page.locator(`meta[property="${property}"]`), property).toHaveAttribute(
          'content',
          /\S/,
        );
      }
      await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', /\S/);

      const ogImage = await page.locator('meta[property="og:image"]').getAttribute('content');
      if (ogImage) {
        const image = await request.get(new URL(ogImage).pathname);
        expect(image.headers()['content-type'], 'og:image is an image').toMatch(/^image\//);
      }

      const jsonLd = await page.locator('script[type="application/ld+json"]').allTextContents();
      expect(jsonLd.length, 'has structured data').toBeGreaterThan(0);
      for (const block of jsonLd) {
        const data = JSON.parse(block) as { '@context'?: string };
        expect(data['@context']).toBe('https://schema.org');
      }

      // Indexable pages carry no robots tag at all, and getAttribute would wait
      // the whole test timeout for it, so read it only when it exists.
      const robotsTag = page.locator('meta[name="robots"]');
      const robotsMeta =
        (await robotsTag.count()) > 0 ? await robotsTag.first().getAttribute('content') : null;
      if (expectIndexable === '1') expect(robotsMeta ?? '').not.toMatch(/noindex/);
      if (expectIndexable === '0') expect(robotsMeta ?? '').toMatch(/noindex/);

      titles.set(path, await page.title());
      descriptions.set(
        path,
        (await page.locator('meta[name="description"]').getAttribute('content')) ?? '',
      );
    });
  }

  expect(new Set(titles.values()).size, 'titles are unique').toBe(titles.size);
  expect(new Set(descriptions.values()).size, 'descriptions are unique').toBe(descriptions.size);
});
