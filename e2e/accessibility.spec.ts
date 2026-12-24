import { test } from '@playwright/test';
import { adultMode, childMode, expectAccessible, makePlan, openApp, openSettings, offer, pick, practise, saveSentence } from './helpers';

const SCREENS = {
  subject: async () => {},
  armed: async page => { await page.getByTestId('word-i').click(); },
  verb: async page => { await pick(page, 'i'); },
  object: async page => { await pick(page, 'i'); await pick(page, 'eat'); },
  modifier: async page => { await pick(page, 'i'); await pick(page, 'eat'); await pick(page, 'rice'); },
  summary: async page => { await pick(page, 'i'); await pick(page, 'eat'); await page.getByTestId('finish-sentence').click(); },
  settings: openSettings,
  guide: async page => { await openSettings(page); await page.getByTestId('open-guide').click(); },
  'few cards': async page => { await openSettings(page); await page.getByRole('button', { name: '4 ใบ' }).click(); await page.getByTestId('close-settings').click(); },
  'add card': async page => { await adultMode(page); await page.getByTestId('add-subject').click(); },
  'saved sentence': async page => { await saveSentence(page); await page.getByTestId('restart-sentence').click(); await page.getByTestId('phrase-0').scrollIntoViewIfNeeded(); },
  'empty day': async page => { await page.getByTestId('tab-today').click(); },
  'edit day': async page => { await makePlan(page); await adultMode(page); await page.getByTestId('plan-0').click(); },
  day: async page => { await makePlan(page, ['toilet', 'doctor', 'sleep']); },
  'day with timer': async page => { await makePlan(page); await page.getByTestId('plan-next').click(); await adultMode(page); await page.getByTestId('timer-3').click(); await childMode(page); },
  activities: async page => { await page.getByTestId('tab-activities').click(); },
  'choice setup': async page => { await page.getByTestId('tab-activities').click(); await adultMode(page); await page.getByTestId('word-guide-doctor').click(); await page.getByTestId('word-milk').click(); },
  'choice empty': async page => { await page.getByTestId('tab-activities').click(); await page.getByTestId('word-choice').click(); },
  'choice offered': async page => { await offer(page, ['milk', 'water']); await page.getByTestId('word-milk').click(); },
  'calm setup': async page => { await page.getByTestId('tab-calm').click(); await adultMode(page); },
  'large text': async page => { await openSettings(page); await page.getByRole('button', { name: 'ใหญ่มาก' }).click(); await page.getByTestId('theme-contrast').click(); await page.getByTestId('close-settings').click(); await pick(page, 'i'); },
  'large text settings': async page => { await openSettings(page); await page.getByRole('button', { name: 'ใหญ่มาก' }).click(); await page.getByTestId('reset').click(); },
  listen: async page => { await page.getByTestId('tab-practice').click(); await page.getByTestId('practice-find').click(); await page.locator('[data-testid^="word-"]').first().click(); },
  steps: async page => { await page.getByTestId('tab-activities').click(); await page.getByTestId('word-guide-doctor').click(); await page.getByTestId('step-next').click(); },
  feelings: async page => { await page.getByTestId('tab-activities').click(); await page.getByTestId('word-feelings').click(); await page.getByTestId('word-scared').click(); await page.getByTestId('word-calm-hug').click(); },
  practice: async page => { await saveSentence(page); await page.getByTestId('tab-practice').click(); },
  'practice round': async page => { await page.getByTestId('tab-practice').click(); await page.getByTestId('practice-start').click(); await page.getByTestId('word-i').click(); },
  'practice setup': async page => { await saveSentence(page); await page.getByTestId('tab-practice').click(); await adultMode(page); await page.getByTestId('word-i').click(); await page.getByTestId('word-eat').click(); },
  'practice stickers': async page => { await page.getByTestId('tab-practice').click(); for (let i = 0; i < 5; i++) await practise(page, i ? 'practice-next' : 'practice-start'); },
  calm: async page => { await page.getByTestId('tab-calm').click(); await page.getByTestId('breathe').click(); },
  'manage cards': async page => { await adultMode(page); await page.getByTestId('word-cat').click(); },
  'word report': async page => { await pick(page, 'i'); await pick(page, 'eat'); await adultMode(page); await page.getByTestId('open-report').click(); },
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
