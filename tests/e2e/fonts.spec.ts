import { expect, test } from '@playwright/test';

/**
 * The Zen fonts ship as hundreds of unicode-range slices for Japanese. Preloading
 * them fetched every slice up front (about 5 MB on each page), which pushed
 * mobile LCP past 20 seconds. The browser should fetch only the slices a page uses.
 */
const MAX_FONT_PRELOADS = 4;

test('pages preload only a few font files', async ({ request }) => {
  for (const path of ['/', '/play/sudoku']) {
    const html = await (await request.get(path)).text();
    const preloads = html.match(/<link[^>]+rel="preload"[^>]+as="font"[^>]*>/g) ?? [];
    expect(preloads.length, `${path} preloads ${preloads.length} font files`).toBeLessThanOrEqual(
      MAX_FONT_PRELOADS,
    );
  }
});
