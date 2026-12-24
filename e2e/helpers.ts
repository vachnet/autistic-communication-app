import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';
import { ACTIVITIES, CALM, GUIDES, NONE, TIME_UP } from '../src/activityCore';
import { SEED_WORDS } from '../src/domain';

export const HEADING = { summary: 'นี่คือสิ่งที่ฉันอยากบอก', settings: 'ตั้งค่า' };
export async function openApp(page: Page) {
  await page.goto('app/');
  await expect(page.getByTestId('word-i')).toBeVisible();
}
/** First tap listens, second tap confirms. */
export async function pick(page: Page, id: string) {
  await page.getByTestId(`word-${id}`).click();
  await page.getByTestId(`word-${id}`).click();
  await expect(page.getByTestId(`selected-${id}`).first()).toBeVisible();
}
export async function openSettings(page: Page) {
  await page.getByTestId('preferences').click({ delay: 1000 });
  await expect(page.getByRole('heading', { name: HEADING.settings, exact: true })).toBeVisible();
}
/** WCAG 2.2 A/AA rules plus axe best practices, page-wide sideways scrolling (1.4.10), and 44px targets (2.5.5). */
export async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
  expect.soft(violations.map(v => `${v.id}: ${v.help} -> ${v.nodes.map(n => n.html.slice(0, 160)).slice(0, 3).join(' | ')}`)).toEqual([]);
  expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'sideways scroll').toBeLessThanOrEqual(0);
  const small = await page.evaluate(() => [...document.querySelectorAll('button,[role=button],a[href],[role=switch]')]
    .map(e => ({ r: ((e.closest('[data-target]') ?? e).getBoundingClientRect()), t: e.getAttribute('aria-label') || e.textContent }))
    .filter(({ r }) => r.width > 0 && (r.width < 44 || r.height < 44)).map(({ r, t }) => `${t} ${Math.round(r.width)}x${Math.round(r.height)}`));
  expect.soft(small, 'touch targets under 44px').toEqual([]);
}
export async function saveSentence(page: Page) {
  await pick(page, 'i');
  await pick(page, 'scared');
  await page.getByTestId('save-sentence').click();
}
/** The mode switch in settings; it changes every tab. */
export async function adultMode(page: Page) {
  await openSettings(page);
  await page.getByTestId('mode-adult').click();
  await expect(page.getByTestId('to-child')).toBeVisible();
}
export const childMode = (page: Page) => page.getByTestId('to-child').click();
export async function makePlan(page: Page, ids = ['eat', 'play', 'sleep']) {
  await page.getByTestId('tab-today').click();
  await adultMode(page);
  for (const id of ids) await page.getByTestId(`word-act-${id}`).click();
  await childMode(page);
}
const SPOKEN = [...SEED_WORDS, ...ACTIVITIES, ...CALM, NONE, TIME_UP, ...GUIDES.flatMap(g => g.steps)];
/** Replaces sound with a record of each clip and its speed. Every clip ends after `ms`. */
export async function trackVoice(page: Page, ms = 0) {
  await page.addInitScript(ms => {
    const w = window as unknown as { voice: { id: string; rate: number }[] }; w.voice = [];
    HTMLMediaElement.prototype.play = async function () {
      w.voice.push({ id: this.src.split('/').pop()!.split('.')[0], rate: this.playbackRate });
      setTimeout(() => { Object.defineProperty(this, 'ended', { value: true, configurable: true }); this.dispatchEvent(new Event('pause')); }, ms);
    };
  }, ms);
  const last = () => page.evaluate(() => (window as unknown as { voice: { id: string; rate: number }[] }).voice.at(-1));
  return { rate: async () => (await last())?.rate, said: async () => { const id = (await last())?.id; return SPOKEN.find(w => w.id === id)?.label; } };
}
/** Finishes one sentence: taps cards until the hint names the next one, as a child would. */
export async function practise(page: Page, button: string) {
  await page.getByTestId(button).click();
  const cards = page.locator('[data-testid^="word-"]');
  await expect(cards.first()).toBeVisible();
  for (let tap = 0; tap < 20 && !await page.getByTestId('practice-again').isVisible(); tap++) {
    const shown = cards.filter({ hasText: 'แตะรูปนี้' });
    await (await shown.count() ? shown : cards.filter({ hasNotText: '✓' }).first()).click();
  }
  await expect(page.getByTestId('practice-again')).toBeVisible();
}
/** An adult puts these on the choice board, then the child opens it. */
export async function offer(page: Page, ids: string[]) {
  await page.getByTestId('tab-activities').click();
  await adultMode(page);
  for (const id of ids) await page.getByTestId(`word-${id}`).click();
  await childMode(page);
  await page.getByTestId('word-choice').click();
}
