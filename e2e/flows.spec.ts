import { expect, test } from '@playwright/test';
import { HEADING, adultMode, childMode, expectAccessible, makePlan, offer, openApp, openSettings, pick, practise, saveSentence, trackVoice } from './helpers';

test('mouse: four words make a sentence, then restart', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await openApp(page);
  for (const id of ['i', 'eat', 'rice']) await pick(page, id);
  await page.getByTestId('word-hot').click();
  await page.getByTestId('word-hot').click();
  await expect(page.getByRole('heading', { name: HEADING.summary })).toBeVisible();
  for (const id of ['i', 'eat', 'rice', 'hot']) await expect(page.getByTestId(`selected-${id}`)).toBeVisible();
  await page.getByTestId('restart-sentence').click();
  await expect(page.getByTestId('word-i')).toBeVisible();
  expect(errors).toEqual([]);
});

test('one tap only listens; another card moves the confirmation', async ({ page }) => {
  await openApp(page);
  await page.getByTestId('word-i').click();
  await page.getByTestId('word-dog').click();
  await expect(page.getByTestId('word-i')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByTestId('word-dog')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('selected-i')).toHaveCount(0);
});

test('tapping a card moves nothing on the screen', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 }); // A click scrolls a card that is partly behind the bottom bar.
  await openApp(page);
  const boxes = () => page.locator('[data-testid^="word-"], [data-testid^="word-"] img').evaluateAll(all => all.map(e => {
    const { x, y, width, height } = e.getBoundingClientRect(); return [x, y, width, height].map(Math.round);
  }));
  const before = await boxes();
  await page.getByTestId('word-i').click();
  await expect(page.getByTestId('word-i')).toHaveAttribute('aria-pressed', 'true');
  expect(await boxes()).toEqual(before);
});

test('built-in words are spoken on a device with no Thai voice, and nothing asks for one', async ({ page }) => {
  await page.addInitScript(() => { speechSynthesis.getVoices = () => []; speechSynthesis.speak = () => { throw new Error('device speech used'); }; });
  const { said } = await trackVoice(page);
  await openApp(page);
  await page.getByTestId('word-i').click();
  await expect.poll(said).toBe('ฉัน');
  await expect(page.getByText(/ติดตั้งเสียงภาษาไทย|เล่นเสียงไม่ได้/)).toHaveCount(0);
});

test('a real clip plays to its end', async ({ page }) => {
  await openApp(page);
  await page.getByTestId('word-i').click();
  await expect(page.getByRole('button', { name: /หยุดเสียง/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /หยุดเสียง/ })).toHaveCount(0, { timeout: 8000 });
  await expect(page.getByText(/เล่นเสียงไม่ได้/)).toHaveCount(0);
});

test('removing a word also removes the words after it', async ({ page }) => {
  await openApp(page);
  for (const id of ['i', 'eat', 'rice']) await pick(page, id);
  await page.getByTestId('selected-eat').click();
  await expect(page.getByTestId('selected-i')).toBeVisible();
  await expect(page.getByTestId('selected-rice')).toHaveCount(0);
  await expect(page.getByTestId('word-eat')).toBeVisible();
});

test('keyboard only: build a sentence, focus is visible and never lost', async ({ page }) => {
  await openApp(page);
  const tabTo = async (id: string) => {
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press('Tab');
      if (await page.evaluate(() => document.activeElement?.getAttribute('data-testid')) === id) return;
    }
    throw new Error(`Tab never reached ${id}`);
  };
  await tabTo('word-i');
  expect(await page.getByTestId('word-i').evaluate(e => getComputedStyle(e).outlineWidth)).toBe('3px');
  await page.keyboard.press('Enter'); await page.keyboard.press('Space');
  await expect(page.getByRole('heading', { name: 'ทำอะไร' })).toBeFocused();
  await tabTo('word-sleep');
  await page.keyboard.press('Enter'); await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'อะไร / ที่ไหน' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('finish-sentence')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: HEADING.summary })).toBeFocused();
});

test('settings gate: one tap does not open; hold or the second button does; Escape returns focus', async ({ page }) => {
  await openApp(page);
  await page.getByTestId('preferences').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByTestId('open-preferences').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByTestId('preferences')).toBeFocused();
  await openSettings(page);
  await page.keyboard.press('Escape');
  await adultMode(page);
  await page.getByTestId('add-subject').click();
  await page.getByRole('button', { name: 'กลับ', exact: true }).click();
  await expect(page.getByTestId('add-subject')).toBeFocused();
});

test('settings survive a reload', async ({ page }) => {
  await openApp(page);
  await openSettings(page);
  await page.getByRole('button', { name: 'ฟ้าเทา' }).click();
  await page.getByRole('button', { name: 'เรียงบัตรคำตามที่ใช้บ่อย' }).click();
  await page.reload();
  await expect(page.getByTestId('word-i')).toBeVisible();
  await openSettings(page);
  await expect(page.getByRole('button', { name: 'ฟ้าเทา' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'เรียงบัตรคำตามที่ใช้บ่อย' })).toHaveAttribute('aria-pressed', 'true');
});

test('cards keep their position after use, and every picture loads', async ({ page }) => {
  await openApp(page);
  const order = () => page.locator('[data-testid^="word-"]').evaluateAll(cards => cards.map(c => c.getAttribute('data-testid')));
  const before = await order();
  await pick(page, 'cat');
  await page.getByTestId('selected-cat').click();
  await expect(page.getByTestId('word-i')).toBeVisible();
  expect(await order()).toEqual(before);
  // Pictures are added to the page a moment after their cards, so wait for every one to be there and loaded.
  await expect.poll(() => page.locator('[data-testid^="word-"] img').evaluateAll(all => all.filter(i => (i as HTMLImageElement).naturalWidth).length)).toBe(before.length);
});

for (const colour of ['เขียวอ่อน', 'ครีมอุ่น', 'ฟ้าเทา']) for (const look of ['เรียบ', 'นุ่มนวล']) {
  test(`${colour} + ${look} meets WCAG 2.2 AA`, async ({ page }) => {
    await openApp(page);
    await openSettings(page);
    await page.getByRole('button', { name: colour }).click();
    await page.getByRole('button', { name: look }).click();
    await expectAccessible(page);
    await page.getByTestId('close-settings').click();
    await pick(page, 'i');
    await page.getByTestId('word-eat').click();
    await expectAccessible(page);
  });
}

test('extra text spacing does not cut text off (WCAG 1.4.12)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openApp(page);
  await page.addStyleTag({ content: '*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}' });
  await pick(page, 'i');
  const cut = await page.evaluate(() => [...document.querySelectorAll('[role=button],[role=listitem],h1,h2')]
    .filter(e => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1).map(e => e.textContent));
  expect(cut).toEqual([]);
});

for (const width of [320, 1280]) test(`landing page is accessible and runs the demo at ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 800 });
  await page.goto('');
  await expect(page.frameLocator('iframe').getByTestId('word-i')).toBeVisible();
  await page.screenshot({ path: `test-results/shots/landing-${width}.png`, fullPage: true });
  await expectAccessible(page);
});

test('fewer cards: pages cycle through every card and restart at each step', async ({ page }) => {
  await openApp(page);
  const cards = page.locator('[data-testid^="word-"]');
  const all = await cards.count();
  await openSettings(page);
  await page.getByRole('button', { name: '4 ใบ' }).click();
  await page.getByTestId('close-settings').click();
  await expect(cards).toHaveCount(4);
  const seen = new Set<string | null>();
  for (let i = 0; i < all / 4; i++) {
    for (const id of await cards.evaluateAll(els => els.map(e => e.getAttribute('data-testid')))) seen.add(id);
    await page.getByTestId('more-cards').click();
  }
  expect(seen.size).toBe(all);
  await expect(page.getByTestId('word-i')).toBeVisible();
  await page.getByTestId('more-cards').click();
  await pick(page, 'dog');
  await expect(page.getByTestId('word-eat')).toBeVisible();
});

test('parent guide: focus moves in and back, Escape returns to settings', async ({ page }) => {
  await openApp(page);
  await openSettings(page);
  await page.getByTestId('open-guide').click();
  await expect(page.getByRole('heading', { level: 1, name: 'ใช้บัตรคำกับเด็กอย่างไร' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: HEADING.settings })).toBeFocused();
});

test('slow speech is used for the next word', async ({ page }) => {
  const { rate } = await trackVoice(page);
  await openApp(page);
  await page.getByTestId('word-i').click();
  await expect.poll(rate).toBeCloseTo(1);
  await openSettings(page);
  await page.getByRole('button', { name: 'ช้า' }).click();
  await page.getByTestId('close-settings').click();
  await page.getByTestId('word-i').click();
  await expect.poll(rate).toBeCloseTo(0.75);
});

for (const width of [320, 390, 1024]) test(`cards stay at the same height through all four steps at ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 844 });
  await openApp(page);
  await page.addStyleTag({ content: '* { line-height: 1.7 !important }' }); // some devices' fonts are taller than this one's
  const top = async () => Math.round((await page.locator('[data-testid^="word-"]').first().boundingBox())!.y);
  const tops = [await top()];
  for (const id of ['i', 'eat', 'noodles']) { await pick(page, id); await page.evaluate(() => scrollTo(0, 0)); tops.push(await top()); }
  expect(new Set(tops).size, tops.join()).toBe(1);
});

test('the summary marks each word while it is spoken, then nothing', async ({ page }) => {
  await trackVoice(page, 400);
  await openApp(page);
  await pick(page, 'i');
  await pick(page, 'scared');
  const border = (id: string) => page.getByTestId(`selected-${id}`).evaluate(e => getComputedStyle(e).borderTopWidth);
  for (const id of ['i', 'scared']) await expect.poll(() => border(id), { intervals: [50] }).toBe('3px');
  expect(await border('i')).not.toBe('3px');
  await expect.poll(() => border('scared')).not.toBe('3px');
});

test.describe('motion', () => {
  /** Lowest opacity seen on any card wrapper after choosing a word. */
  const lowest = async (page: import('@playwright/test').Page) => {
    await page.evaluate(() => {
      const w = window as unknown as { low: number }; w.low = 1;
      const look = () => { document.querySelectorAll('[data-testid^="word-"],[data-testid^="selected-"]').forEach(e => { w.low = Math.min(w.low, Number(getComputedStyle(e.parentElement!).opacity)); }); requestAnimationFrame(look); };
      look();
    });
    await pick(page, 'i');
    await page.waitForTimeout(500);
    const end = await page.getByTestId('selected-i').evaluate(e => getComputedStyle(e.parentElement!).opacity);
    expect(end).toBe('1');
    return page.evaluate(() => (window as unknown as { low: number }).low);
  };
  test('none when the device asks for reduced motion', async ({ page }) => {
    await openApp(page);
    expect(await lowest(page)).toBe(1);
  });
  test('pictures fade in by default, and parents can turn it off', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await openApp(page);
    expect(await lowest(page)).toBeLessThan(1);
    await openSettings(page);
    await page.getByRole('button', { name: 'ให้รูปค่อย ๆ ปรากฏ' }).click();
    await page.reload();
    await expect(page.getByTestId('word-i')).toBeVisible();
    expect(await lowest(page)).toBe(1);
  });
});

test('day plan and saved sentence survive a reload', async ({ page }) => {
  await openApp(page);
  await saveSentence(page);
  await makePlan(page);
  await page.getByTestId('plan-next').click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'ฉัน กลัว' })).toBeVisible();
  await page.getByTestId('tab-today').click();
  await expect(page.getByTestId('word-act-play')).toBeVisible();
  await expect(page.getByRole('listitem', { name: 'กินข้าว ทำแล้ว' })).toBeVisible();
});

test('the child sees what to do now with its details; the plan changes only on the adult side', async ({ page }) => {
  await openApp(page);
  await makePlan(page, ['brush', 'doctor', 'play']);
  await expect(page.locator('[data-testid^="word-"]')).toHaveCount(1);
  await expect(page.getByRole('heading', { name: 'ตอนนี้' })).toBeInViewport({ ratio: 1 });
  for (const id of ['plan-restart', 'plan-note', 'timer-5', 'plan-0']) await expect(page.getByTestId(id)).toHaveCount(0);
  await adultMode(page);
  await page.getByTestId('plan-0').click();
  await page.getByTestId('plan-note').fill('แปรงกับแม่');
  await page.getByTestId('plan-minutes-5').click();
  await childMode(page);
  await page.reload();
  await page.getByTestId('tab-today').click();
  await expect(page.getByText('แปรงกับแม่')).toBeVisible();
  await page.getByTestId('plan-timer').click();
  await expect(page.getByTestId('timer-text')).toHaveText('เหลือประมาณ 5 นาที');
  await expect(page.getByTestId('timer-stop')).toHaveCount(0);
  await page.getByTestId('plan-steps').click();
  for (let i = 0; i < 5; i++) await page.getByTestId('step-next').click();
  await expect(page.getByTestId('word-act-doctor')).toBeVisible(); // The last step finishes the activity and its timer.
  await expect(page.getByTestId('timer-text')).toHaveCount(0);
  await page.getByTestId('plan-steps').click();
  for (let i = 0; i < 5; i++) await page.getByTestId('step-next').click();
  await expect(page.getByTestId('word-act-doctor')).toBeVisible(); // A story is only read, not done.
});

test('one switch changes every tab, works from the keyboard, and a reload is back on the child side', async ({ page }) => {
  await openApp(page);
  await page.getByTestId('preferences').press('Enter');
  await page.getByTestId('open-preferences').press('Enter');
  await page.getByTestId('mode-adult').press('Enter');
  for (const [tab, title] of [['talk', 'จัดการบัตรคำ'], ['today', 'จัดตารางวันนี้'], ['practice', 'ตั้งแบบฝึก'], ['activities', 'จัดกิจกรรม'], ['calm', 'จัดหน้าพัก']]) {
    await page.getByTestId(`tab-${tab}`).click();
    await expect(page.getByRole('heading', { name: title })).toBeVisible();
  }
  await page.getByTestId('preferences').click(); // no hold needed on the adult side
  await page.getByTestId('mode-child').click();
  await expect(page.getByRole('heading', { name: 'พักก่อนได้' })).toBeVisible();
  await adultMode(page);
  await page.reload();
  await expect(page.getByTestId('word-i')).toBeVisible();
  await expect(page.getByTestId('to-child')).toHaveCount(0);
});

test('an adult can take away tabs, guides and calm cards; talking always stays', async ({ page }) => {
  await openApp(page);
  await page.getByTestId('tab-activities').click();
  await adultMode(page);
  await page.getByTestId('word-guide-haircut').click();
  await page.getByTestId('tab-calm').click();
  await page.getByTestId('word-calm-hug').click();
  await openSettings(page);
  for (const name of ['วันนี้', 'พัก']) await page.getByRole('group', { name: 'แท็บที่เด็กเห็น' }).getByRole('button', { name }).click();
  await page.getByTestId('mode-child').click();
  await expect(page.getByTestId('word-i')).toBeVisible(); // The open tab was taken away, so the child is on the talk tab.
  await expect(page.locator('[data-testid^="tab-"]')).toHaveCount(3);
  await page.getByTestId('tab-activities').click();
  await expect(page.getByTestId('word-guide-haircut')).toHaveCount(0);
  await expect(page.getByTestId('word-guide-doctor')).toBeVisible();
});

test('text size and pictures-only cards apply everywhere, and reset brings the defaults back', async ({ page }) => {
  await openApp(page);
  const label = page.getByTestId('word-i').getByText('ฉัน', { exact: true });
  const size = () => label.evaluate(e => getComputedStyle(e).fontSize);
  const before = parseFloat(await size());
  await openSettings(page);
  await page.getByRole('button', { name: 'ใหญ่มาก' }).click();
  await page.getByTestId('close-settings').click();
  expect(parseFloat(await size())).toBeCloseTo(before * 1.4, 1);
  await openSettings(page);
  await page.getByRole('button', { name: 'แสดงคำใต้รูป' }).click();
  await page.getByTestId('close-settings').click();
  await expect(label).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'ฉัน' })).toBeVisible(); // still named for screen readers
  await openSettings(page);
  await page.getByTestId('reset').click();
  await page.getByTestId('reset-yes').click();
  await page.getByTestId('close-settings').click();
  expect(parseFloat(await size())).toBe(before);
});

test('timer: blocks go out, it keeps running on another tab, and says when time is up', async ({ page }) => {
  const { said } = await trackVoice(page);
  await page.clock.install();
  await openApp(page);
  await page.getByTestId('tab-today').click();
  await adultMode(page);
  await page.getByTestId('timer-5').click();
  await childMode(page);
  await expect(page.getByTestId('timer-text')).toHaveText('เหลือประมาณ 5 นาที');
  await page.clock.runFor(150_000);
  await expect(page.getByTestId('timer-text')).toHaveText('เหลือประมาณ 3 นาที');
  await page.getByTestId('tab-calm').click();
  await page.clock.runFor(151_000);
  await expect.poll(said).toBe('หมดเวลาแล้ว');
  await page.getByTestId('tab-today').click();
  await expect(page.getByTestId('timer-text')).toHaveText('หมดเวลาแล้ว');
  await page.getByTestId('timer-stop').click();
  await expect(page.getByTestId('timer-text')).toHaveCount(0);
});

test('choice board: an adult sets it, each choice is a sentence, and "none" is always there', async ({ page }) => {
  const { said } = await trackVoice(page);
  await openApp(page);
  await offer(page, ['milk', 'water', 'juice', 'rice', 'banana']);
  await expect(page.locator('[data-testid^="word-"]')).toHaveCount(5); // four at most, plus none
  await page.getByTestId('word-choice-none').click();
  await expect.poll(said).toBe('ไม่เอาเลย');
  await page.getByTestId('word-milk').click();
  await expect(page.getByTestId('said')).toContainText('ฉัน ต้องการ');
  await page.reload(); // The board stays ready for the child.
  await page.getByTestId('tab-activities').click();
  await page.getByTestId('word-choice').click();
  await expect(page.locator('[data-testid^="word-"]')).toHaveCount(5);
});

test('a feeling is said as a sentence, with something that may help', async ({ page }) => {
  await openApp(page);
  await page.getByTestId('tab-activities').click();
  await page.getByTestId('word-feelings').click();
  await page.getByTestId('word-scared').click();
  await page.getByTestId('word-calm-hug').click();
  await expect(page.getByTestId('said')).toContainText('ฉัน กลัว ขอกอดหน่อย');
  await page.getByTestId('feeling-change').click();
  await page.getByTestId('word-happy').click();
  await expect(page.locator('[data-testid^="word-"]')).toHaveCount(0);
});

test('practice: help fades, another card is named and not punished, and five stars become a sticker that stays', async ({ page }) => {
  test.slow();
  await openApp(page);
  await page.getByTestId('tab-practice').click();
  await adultMode(page);
  for (const id of ['i', 'go', 'school']) await page.getByTestId(`word-${id}`).click();
  await page.getByTestId('practice-add').click();
  await page.getByTestId('word-act-play').click(); // the real activity for a full board
  await childMode(page);
  await expect(page.locator('[data-testid^="practice-set-"]')).toHaveCount(1);
  await page.getByTestId('practice-start').click();
  await expect(page.locator('[data-testid^="word-"]')).toHaveCount(3);
  await page.getByTestId('word-school').click();
  await expect(page.getByText('นี่คือ โรงเรียน · ลองแตะ ฉัน')).toBeVisible();
  for (const id of ['i', 'go', 'school']) await page.getByTestId(`word-${id}`).click();
  await expect(page.getByRole('img', { name: 'ดาว 1 จาก 5 ดวง' })).toBeVisible();
  await page.getByTestId('practice-next').click();
  await expect(page.getByText('แตะรูปนี้')).toHaveCount(0); // level 2: no hint until it is needed
  await page.getByTestId('practice-back').click();
  for (let i = 0; i < 4; i++) await practise(page, i ? 'practice-next' : 'practice-start');
  await expect(page.getByText('ได้ทำสิ่งนี้แล้ว: เล่น')).toBeVisible();
  await page.getByTestId('sticker-1').click();
  await expect(page.getByRole('img', { name: 'ดาว 0 จาก 5 ดวง' })).toBeVisible();
  await page.reload();
  await page.getByTestId('tab-practice').click();
  await expect(page.getByRole('img', { name: 'สติกเกอร์ 1 อัน' })).toBeVisible();
});

test('practice offers sentences the child has made, and an adult can turn stars off', async ({ page }) => {
  await openApp(page);
  await pick(page, 'i');
  await pick(page, 'happy');
  await page.getByTestId('tab-practice').click();
  await expect(page.getByTestId('practice-own-0')).toContainText('ฉัน ดีใจ');
  await adultMode(page);
  await page.getByTestId('practice-rewards').click();
  await childMode(page);
  await expect(page.getByRole('img', { name: /ดาว/ })).toHaveCount(0);
});

test('listen and find: the spoken word is always one of the pictures, and the right one is confirmed', async ({ page }) => {
  const { said } = await trackVoice(page);
  await openApp(page);
  await page.getByTestId('tab-practice').click();
  await page.getByTestId('practice-find').click();
  for (let round = 0; round < 5; round++) {
    await expect(page.getByText('แตะรูปที่ได้ยิน')).toBeVisible();
    await page.getByTestId('listen-again').click();
    const target = await said();
    const names = await page.locator('[data-testid^="word-"]').evaluateAll(els => els.map(e => e.getAttribute('aria-label')));
    expect(names).toContain(target);
    const wrong = names.find(n => n !== target)!;
    await page.getByRole('button', { name: wrong, exact: true }).click();
    await expect(page.getByText(`นี่คือ ${wrong}`, { exact: true })).toBeVisible();
    await page.getByRole('button', { name: target, exact: true }).click();
    await expect(page.getByText(`✓ ใช่ นี่คือ ${target}`)).toBeVisible();
    await page.getByTestId('listen-next').click();
  }
});

test('every step guide and story can be read to the end, with its pictures', async ({ page }) => {
  test.slow();
  await openApp(page);
  await page.getByTestId('tab-activities').click();
  const guides = await page.locator('[data-testid^="word-guide-"]').evaluateAll(els => els.map(e => e.getAttribute('data-testid')!));
  expect(guides).toHaveLength(8);
  for (const id of guides) {
    await page.getByTestId(id).click();
    for (;;) {
      await expect.poll(() => page.locator('main img, [role=main] img').first().evaluate(i => (i as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
      const last = (await page.getByTestId('step-next').textContent())!.includes('เสร็จแล้ว');
      await page.getByTestId('step-next').click();
      if (last) break;
    }
    await expect(page.getByTestId(id)).toBeVisible();
  }
});

test('calm corner: breathing changes only when started, and stops', async ({ page }) => {
  await page.clock.install();
  await openApp(page);
  await page.getByTestId('tab-calm').click();
  await page.getByTestId('breathe').click();
  await expect(page.getByTestId('breath-text')).toHaveText('หายใจเข้า');
  await page.clock.runFor(4100);
  await expect(page.getByTestId('breath-text')).toHaveText('หายใจออก');
  await page.getByTestId('breathe').click();
  await page.clock.runFor(4100);
  await expect(page.getByTestId('breath-text')).toContainText('วงกลมเติม');
});

test('hidden cards leave the board and come back', async ({ page }) => {
  await openApp(page);
  const toggle = async () => {
    await adultMode(page);
    await page.getByTestId('word-cat').click();
    await childMode(page);
  };
  await toggle();
  await expect(page.getByTestId('word-cat')).toHaveCount(0);
  await page.reload();
  await expect(page.getByTestId('word-i')).toBeVisible();
  await expect(page.getByTestId('word-cat')).toHaveCount(0);
  await toggle();
  await expect(page.getByTestId('word-cat')).toBeVisible();
});

test('changing tabs keeps the unfinished sentence', async ({ page }) => {
  await openApp(page);
  await pick(page, 'i');
  await page.getByTestId('tab-calm').click();
  await expect(page.getByRole('heading', { name: 'พักก่อนได้' })).toBeFocused();
  await page.getByTestId('tab-talk').click();
  await expect(page.getByTestId('selected-i')).toBeVisible();
});

for (const height of [568, 844]) test(`the speak button is on screen for a four-word sentence at ${height}px height`, async ({ page }) => {
  await page.setViewportSize({ width: height < 600 ? 320 : 390, height });
  await openApp(page);
  for (const id of ['i', 'eat', 'rice', 'hot']) await pick(page, id);
  const button = (await page.getByRole('button', { name: /พูดอีกครั้ง|หยุดเสียง/ }).boundingBox())!;
  const nav = (await page.getByRole('navigation').boundingBox())!;
  expect(button.y + button.height).toBeLessThanOrEqual(nav.y);
});
