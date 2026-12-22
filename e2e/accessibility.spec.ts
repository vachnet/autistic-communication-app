import { test } from '@playwright/test';
import { expectAccessible, openApp, openSettings, pick } from './helpers';

const SCREENS = {
  subject: async () => {},
  armed: async page => { await page.getByTestId('word-i').click(); },
  verb: async page => { await pick(page, 'i'); },
  object: async page => { await pick(page, 'i'); await pick(page, 'eat'); },
  modifier: async page => { await pick(page, 'i'); await pick(page, 'eat'); await pick(page, 'rice'); },
  summary: async page => { await pick(page, 'i'); await pick(page, 'eat'); await page.getByTestId('finish-sentence').click(); },
  settings: openSettings,
  guide: async page => { await openSettings(page); await page.getByTestId('open-guide').click(); },
  'few cards': async page => { await openSettings(page); await page.getByRole('button', { name: '4 ใบ' }).click(); await page.getByRole('button', { name: 'กลับไปเลือกคำ' }).click(); },
  'add card': async page => { await page.getByTestId('add-word').click(); },
} satisfies Record<string, (page: import('@playwright/test').Page) => Promise<void>>;

// 320px is also what a 1280px screen shows at 400% zoom (WCAG 1.4.10).
for (const [size, viewport] of Object.entries({ narrow: { width: 320, height: 568 }, phone: { width: 390, height: 844 }, tablet: { width: 1024, height: 768 } })) {
  test.describe(size, () => {
    test.use({ viewport });
    for (const [name, go] of Object.entries(SCREENS)) {
      test(`${name} screen meets WCAG 2.2 AA`, async ({ page }, info) => {
        await openApp(page);
        await go(page);
        await info.attach(name, { body: await page.screenshot({ path: `test-results/shots/${size}-${name}.png` }), contentType: 'image/png' });
        await expectAccessible(page);
      });
    }
  });
}
