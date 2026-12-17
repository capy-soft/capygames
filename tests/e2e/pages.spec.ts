import { expect, type Page, test } from '@playwright/test';

import { getSitemapPaths } from './sitemap';

/** Visible text that must never ship. */
const PLACEHOLDER_TEXT = /lorem ipsum|\bTODO\b|\{\{|\}\}/i;

/**
 * An optional private denylist, for rules like "never show the client's legal
 * name": one entry per line, or separated by `|`, matched case-insensitively. It
 * comes from the FORBIDDEN_STRINGS secret and is never committed, so failures
 * name an entry's position, never its text.
 */
const FORBIDDEN_STRINGS = (process.env.FORBIDDEN_STRINGS ?? '')
  .split(/\r?\n|\|/)
  .map((entry) => entry.trim().toLowerCase())
  .filter(Boolean);

function collectProblems(page: Page, origin: string) {
  const problems: string[] = [];

  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(`console: ${message.text()}`);
  });
  page.on('pageerror', (error) => {
    problems.push(`page error: ${error.message}`);
  });
  page.on('response', (response) => {
    if (response.url().startsWith(origin) && response.status() >= 400) {
      problems.push(`${response.status()} ${response.url()}`);
    }
  });

  return problems;
}

test('every sitemap page renders cleanly', async ({ page, request, baseURL }) => {
  const paths = await getSitemapPaths(request);
  expect(paths.length).toBeGreaterThan(0);

  for (const path of paths) {
    await test.step(path, async () => {
      const problems = collectProblems(page, new URL(baseURL ?? '/').origin);
      const response = await page.goto(path, { waitUntil: 'load' });

      expect(response?.status(), 'HTTP status').toBe(200);
      await expect(page, 'has a title').toHaveTitle(/\S/);
      // Search engines show roughly 50-160 characters.
      await expect(page.locator('meta[name="description"]')).toHaveAttribute(
        'content',
        /^.{50,160}$/,
      );
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        new RegExp(`${path === '/' ? '/?' : path}$`),
      );
      await expect(page.locator('h1'), 'exactly one h1').toHaveCount(1);
      await expect(page.locator('img:not([alt])'), 'images have alt text').toHaveCount(0);
      await expect(page.locator('body')).not.toContainText(PLACEHOLDER_TEXT);

      expect(problems, 'console errors and failed requests').toEqual([]);
      page.removeAllListeners();
    });
  }
});

test('no page shows a forbidden string', async ({ page, request }) => {
  test.skip(FORBIDDEN_STRINGS.length === 0, 'FORBIDDEN_STRINGS is not set');
  const paths = await getSitemapPaths(request);
  const found: string[] = [];

  for (const path of paths) {
    await page.goto(path);
    const sources = await page.evaluate(() => {
      const all = (selector: string, read: (element: Element) => string | null) =>
        [...document.querySelectorAll(selector)].map((element) => read(element) ?? '').join('\n');
      return {
        text: document.body.innerText,
        attributes: all('[alt], [title], [aria-label]', (element) =>
          ['alt', 'title', 'aria-label'].map((name) => element.getAttribute(name)).join('\n'),
        ),
        metadata: `${document.title}\n${all('meta[content]', (meta) => meta.getAttribute('content'))}`,
        'JSON-LD': all('script[type="application/ld+json"]', (script) => script.textContent),
      };
    });
    for (const [where, content] of Object.entries(sources)) {
      const haystack = content.replace(/\s+/g, ' ').toLowerCase();
      FORBIDDEN_STRINGS.forEach((entry, index) => {
        if (haystack.includes(entry)) found.push(`entry ${index + 1} in the ${where} of ${path}`);
      });
    }
  }

  expect(found, 'FORBIDDEN_STRINGS entries found (counted from 1)').toEqual([]);
});

test('internal links resolve', async ({ page, request }) => {
  const paths = await getSitemapPaths(request);
  const links = new Set<string>();

  for (const path of paths) {
    await page.goto(path);
    const hrefs = await page
      .locator('a[href^="/"]')
      .evaluateAll((anchors) => anchors.map((a) => a.getAttribute('href') ?? ''));
    for (const href of hrefs) links.add(href.split('#')[0] ?? href);
  }

  for (const href of [...links].filter(Boolean)) {
    const response = await request.get(href);
    expect(response.status(), `link ${href}`).toBeLessThan(400);
  }
});

test('unknown routes get the 404 page', async ({ page }) => {
  const response = await page.goto('/capy-web-missing-page-check');

  expect(response?.status()).toBe(404);
  await expect(page.locator('a[href="/"]').first()).toBeVisible();
});
