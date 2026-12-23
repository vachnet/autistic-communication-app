import assert from 'node:assert/strict';
import test from 'node:test';
import { ACTIVITIES, CALM, GUIDES, listenRound, nowAndNext, wordReport } from './activityCore.ts';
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
