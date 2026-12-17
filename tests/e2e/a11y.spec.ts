import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

import { getSitemapPaths } from './sitemap';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

test('no serious or critical accessibility violations', async ({ page, request }) => {
  const paths = await getSitemapPaths(request);

  for (const path of paths) {
    await test.step(path, async () => {
      await page.goto(path);
      const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
      const violations = results.violations
        .filter((v) => v.impact === 'serious' || v.impact === 'critical')
        .map((v) => `${v.id} (${v.impact}): ${v.help} — ${v.nodes.length} node(s)`);

      expect(violations).toEqual([]);
    });
  }
});
