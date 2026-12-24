import { test } from '@playwright/test';
import { expectAccessible, makePlan, openApp, openPlan, openPractice, openSettings, pick, practise, saveSentence } from './helpers';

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
  'saved sentence': async page => { await saveSentence(page); await page.getByTestId('restart-sentence').click(); await page.getByTestId('phrase-0').scrollIntoViewIfNeeded(); },
  'empty day': async page => { await page.getByTestId('tab-today').click(); },
  'edit day': async page => { await makePlan(page); await openPlan(page); await page.getByTestId('plan-0').click(); },
  day: async page => { await makePlan(page, ['toilet', 'doctor', 'sleep']); await page.getByTestId('plan-edit').click(); },
  'day with timer': async page => { await makePlan(page); await page.getByTestId('plan-next').click(); await openPlan(page); await page.getByTestId('timer-3').click(); await page.getByTestId('plan-done').click(); },
  activities: async page => { await page.getByTestId('tab-activities').click(); },
  'choice setup': async page => { await page.getByTestId('tab-activities').click(); await page.getByTestId('word-choice').click(); await page.getByTestId('word-milk').click(); },
  'choice offered': async page => {
    await page.getByTestId('tab-activities').click(); await page.getByTestId('word-choice').click();
    await page.getByTestId('word-milk').click(); await page.getByTestId('word-water').click(); await page.getByTestId('choice-offer').click(); await page.getByTestId('word-milk').click();
  },
  listen: async page => { await page.getByTestId('tab-practice').click(); await page.getByTestId('practice-find').click(); await page.locator('[data-testid^="word-"]').first().click(); },
  steps: async page => { await page.getByTestId('tab-activities').click(); await page.getByTestId('word-guide-doctor').click(); await page.getByTestId('step-next').click(); },
  feelings: async page => { await page.getByTestId('tab-activities').click(); await page.getByTestId('word-feelings').click(); await page.getByTestId('word-scared').click(); await page.getByTestId('word-calm-hug').click(); },
  practice: async page => { await saveSentence(page); await page.getByTestId('tab-practice').click(); await page.getByTestId('practice-edit').click(); },
  'practice round': async page => { await page.getByTestId('tab-practice').click(); await page.getByTestId('practice-start').click(); await page.getByTestId('word-i').click(); },
  'practice setup': async page => { await saveSentence(page); await openPractice(page); await page.getByTestId('word-i').click(); await page.getByTestId('word-eat').click(); },
  'practice stickers': async page => { await page.getByTestId('tab-practice').click(); for (let i = 0; i < 5; i++) await practise(page, i ? 'practice-next' : 'practice-start'); },
  calm: async page => { await page.getByTestId('tab-calm').click(); await page.getByTestId('breathe').click(); },
  'manage cards': async page => { await openSettings(page); await page.getByTestId('open-cards').click(); await page.getByTestId('word-cat').last().click(); },
  'word report': async page => { await pick(page, 'i'); await pick(page, 'eat'); await openSettings(page); await page.getByTestId('open-report').click(); },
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
