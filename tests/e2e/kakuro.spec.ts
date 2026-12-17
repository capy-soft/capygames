import { expect, test } from '@playwright/test';

// The board is one Tab stop, and a digit always goes into the cell with the
// focus ring: reaching a cell by Tab or arrow keys selects it.
test('kakuro takes digits in the focused cell', async ({ page }) => {
  await page.goto('/play/kakuro');
  await page.getByRole('button', { name: /^(Play|Resume|Continue)/ }).click();

  const board = page.getByRole('grid', { name: 'Kakuro board' });
  const cells = board.getByRole('gridcell', { name: /^Row \d+, column \d+/ });
  await expect(cells.first()).toBeVisible();

  // Exactly one answer cell is in the Tab order.
  const tabbable = await cells.evaluateAll(
    (els) => els.filter((el) => el.getAttribute('tabindex') === '0').length,
  );
  expect(tabbable).toBe(1);

  // Select one cell with the mouse, then move focus with the arrow keys.
  await cells.first().click();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  const focused = page.locator('[data-cell]:focus');
  await expect(focused).toHaveAttribute('aria-selected', 'true');

  const label = await focused.getAttribute('aria-label');
  const position = label?.split(',').slice(0, 2).join(',') ?? '';
  await page.keyboard.press('7');
  await expect(board.getByRole('gridcell', { name: `${position}, 7` })).toBeFocused();
});

// Kakuro has no size variable of its own, and the pad's fixed 44px keys pushed
// "9" off a phone screen, where it couldn't be tapped.
test('every number pad key fits on screen', async ({ page }) => {
  for (const game of ['kakuro', 'sudoku']) {
    await page.goto(`/play/${game}`);
    await page.getByRole('button', { name: /^(Play|Continue)/ }).click();
    const nine = page.getByRole('button', { name: 'Enter 9' });
    await expect(nine).toBeVisible();
    const box = await nine.boundingBox();
    const width = page.viewportSize()?.width ?? 0;
    expect(box && box.x + box.width, `${game}: "9" ends past the screen edge`).toBeLessThanOrEqual(
      width,
    );
  }
});
