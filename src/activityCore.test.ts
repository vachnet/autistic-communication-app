import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { ACTIVITIES, CALM, GUIDES, NONE, TIME_UP, listenRound, nowAndNext, wordReport } from './activityCore.ts';
import { SEED_WORDS } from './domain.ts';

test('every built-in picture card has its own id, a label and a picture', () => {
  const all = [...SEED_WORDS, ...ACTIVITIES, ...CALM, ...GUIDES.flatMap(g => [g.card, ...g.steps])];
  assert.equal(new Set(all.map(w => w.id)).size, all.length);
  for (const word of all) assert.ok(word.label && word.emoji, word.id);
});
test('now and next skip finished items, in any order', () => {
  const plan = [true, false, true, false, false].map((done, i) => ({ id: `${i}`, done }));
  assert.deepEqual(nowAndNext(plan), [1, 3]);
  assert.deepEqual(nowAndNext([{ id: 'a', done: true }]), []);
});
test('a listening question has distinct pictures and always contains its answer', () => {
  for (let i = 0; i < 500; i++) {
    const { options, target } = listenRound(SEED_WORDS, 'eat');
    assert.equal(options.length, 3);
    assert.equal(new Set(options.map(o => o.emoji)).size, 3);
    assert.ok(options.includes(target));
    assert.notEqual(target.id, 'eat');
  }
});
test('a listening question with too few cards has no answer instead of failing', () => {
  assert.equal(listenRound([]).target, undefined);
  assert.equal(listenRound([SEED_WORDS[0]], 'i').target, undefined);
});
test('the word report lists only used words, most used first', () => {
  assert.deepEqual(wordReport(SEED_WORDS, { i: 1, eat: 3, gone: 9 }).map(r => [r.word.id, r.count]), [['eat', 3], ['i', 1]]);
});
test('every spoken built-in label has a voice clip, and no clip is left over', () => {
  const clips = [...readFileSync('src/voiceClips.ts', 'utf8').matchAll(/^  '(.+)': require\('\.\.\/(.+)'\),$/gm)];
  const labels = new Set([...SEED_WORDS, ...ACTIVITIES, ...CALM, NONE, TIME_UP, ...GUIDES.flatMap(g => g.steps)].map(w => w.label));
  assert.deepEqual(new Set(clips.map(c => c[1])), labels);
  for (const [, label, file] of clips) assert.ok(existsSync(file), label);
});
test('every picture used by a built-in card is bundled', () => {
  const bundled = new Set([...readFileSync('src/emojiImages.ts', 'utf8').matchAll(/^  '(.+)': require/gm)].map(m => m[1]));
  for (const w of [...SEED_WORDS, ...ACTIVITIES, ...CALM, NONE, ...GUIDES.flatMap(g => [g.card, ...g.steps])]) assert.ok(bundled.has(w.emoji), `${w.id} ${w.emoji}`);
});
