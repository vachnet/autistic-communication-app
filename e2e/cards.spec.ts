import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, openApp, openSettings } from './helpers';

// Playwright hides scrollbars. A visible one takes width from the page, which once left one card per row.
test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } });

const perRow = (page: Page) => page.locator('[data-testid^="word-"]').evaluateAll(cards => {
  const top = cards[0].getBoundingClientRect().top;
  return cards.filter(card => Math.abs(card.getBoundingClientRect().top - top) < 2).length;
});
for (const width of [360, 390, 422]) test(`two cards per row on every board at ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 844 });
  await openApp(page);
  await expect.poll(() => perRow(page)).toBe(2);
  await page.getByTestId('tab-activities').click();
  await expect.poll(() => perRow(page)).toBe(2);
  await page.getByTestId('word-choice').click();
  await expect.poll(() => perRow(page)).toBe(2);
  await page.getByTestId('tab-calm').click();
  await expect.poll(() => perRow(page)).toBe(2);
});
for (const [size, count] of [['เล็ก', 3], ['ใหญ่', 1]] as const) test(`card size ${size} shows ${count} per row and stays accessible`, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openApp(page);
  await openSettings(page);
  await page.getByRole('group', { name: 'ขนาดบัตรคำ' }).getByRole('button', { name: size }).click();
  await page.getByRole('button', { name: 'กลับไปเลือกคำ' }).click();
  await expect.poll(() => perRow(page)).toBe(count);
  const card = page.getByTestId('word-i');
  const before = await card.boundingBox();
  await card.click(); // The hint must not resize the card.
  await expect(card).toContainText('แตะอีกครั้ง');
  expect(await card.boundingBox()).toEqual(before);
  await expectAccessible(page);
  await page.getByTestId('tab-activities').click();
  await page.getByTestId('word-choice').click();
  await expect.poll(() => perRow(page)).toBe(count);
  await expectAccessible(page);
});
