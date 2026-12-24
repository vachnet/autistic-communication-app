import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync, readFileSync } from 'node:fs';
import { SEED_WORDS, STAGES, selectWord, type Selection } from './domain.ts';
import { RECENT_LIMIT, STAR_GOAL, STARTERS, STICKERS, chooseSticker, emptyPractice, finishPractice, levelOf, practiceCards, rememberSentence, stickerChoices } from './practiceCore.ts';

const word = (id: string) => SEED_WORDS.find(w => w.id === id)!;
test('starter sentences follow the sentence rules', () => {
  for (const ids of STARTERS) {
    const built = ids.reduce<Selection>((selection, id) => selectWord(selection, word(id)), {});
    assert.deepEqual(STAGES.flatMap(stage => built[stage]?.id ?? []), ids);
  }
});
test('help fades one level at a time and stops at the last', () => {
  let practice = emptyPractice();
  const levels = [0, 1, 2, 3].map(() => { const level = levelOf(practice, ['i', 'eat']); practice = finishPractice(practice, ['i', 'eat']); return level; });
  assert.deepEqual(levels, [1, 2, 3, 3]);
  assert.equal(levelOf(practice, ['i', 'sleep']), 1);
});
test('stars fill the board, become a sticker, and are not counted when an adult turns rewards off', () => {
  let practice = emptyPractice();
  for (let i = 0; i < STAR_GOAL + 2; i++) practice = finishPractice(practice, ['i', 'eat']);
  assert.equal(practice.stars, STAR_GOAL);
  const [, second] = stickerChoices(practice);
  practice = chooseSticker(practice, second);
  assert.deepEqual([practice.stars, practice.stickers], [0, [second]]);
  assert.equal(finishPractice({ ...practice, rewards: false }, ['i', 'eat']).stars, 0);
});
test('the three stickers to choose from are always different and bundled', () => {
  const bundled = readFileSync('src/emojiImages.ts', 'utf8');
  for (const sticker of STICKERS) assert.ok(bundled.includes(`'${sticker}': require`), sticker);
  for (let n = 0; n < 20; n++) assert.equal(new Set(stickerChoices({ ...emptyPractice(), stickers: Array(n).fill('🐕') })).size, 3);
  for (const icon of ['star', 'star-outline']) assert.ok(existsSync(`assets/icons/${icon}.png`));
});
test('recent sentences are unique, newest first and limited', () => {
  let practice = emptyPractice();
  for (let i = 0; i < 15; i++) practice = rememberSentence(practice, ['i', `v${i}`]);
  practice = rememberSentence(practice, ['i', 'v10']);
  assert.equal(practice.recent.length, RECENT_LIMIT);
  assert.deepEqual(practice.recent.slice(0, 2), [['i', 'v10'], ['i', 'v14']]);
});
test('a round holds the whole sentence; only the last level adds other cards, and no picture appears twice', () => {
  const sentence = ['i', 'play', 'ball'].map(word); // "play" and "doll" share a picture
  for (let n = 0; n < 200; n++) for (const level of [1, 2, 3]) {
    const cards = practiceCards(sentence, SEED_WORDS, level);
    assert.equal(cards.length, level === 3 ? 5 : 3);
    assert.ok(sentence.every(w => cards.includes(w)));
    assert.equal(new Set(cards.map(c => c.emoji)).size, cards.length);
  }
});
