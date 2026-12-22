import assert from 'node:assert/strict';
import test from 'node:test';
import { backupHeader, backupLine, readBackup } from './backupCore.ts';
import type { Word } from './domain.ts';

const card = (n: number): Word => ({ id: `custom-${n}`, stage: 'object', label: n === 1 ? 'ยาย' : '', emoji: '📷', imageUri: `file:///old/custom-${n}.jpg`, audioUri: `file:///old/custom-${n}.m4a` });
const file = (...words: Word[]) => backupHeader(words.length) + words.map(w => backupLine(w, 'aW1n', 'c25k')).join('');
async function restore(text: string, known: string[] = [], chunk = 7) {
  const bytes = new TextEncoder().encode(text);
  let at = 0;
  const media = new Map<string, string>();
  const words = readBackup(async () => bytes.slice(at, at += chunk), known, {
    keep: async (name, data) => { media.set(name, data); return name; }, drop: name => { media.delete(name); },
  });
  return { words: await words.catch((error: Error) => error), media };
}

test('cards round-trip in order, even when Thai text is split between reads', async () => {
  const { words, media } = await restore(file(card(1), card(2)));
  assert.deepEqual(words, [1, 2].map(n => ({ ...card(n), imageUri: `custom-${n}.jpg`, audioUri: `custom-${n}.m4a` })));
  assert.equal(media.get('custom-1.jpg'), 'aW1n');
  assert.equal(media.get('custom-2.m4a'), 'c25k');
});
test('cards already on the device are never replaced or duplicated', async () => {
  const { words, media } = await restore(file(card(1), card(2), card(2)), ['custom-1']);
  assert.deepEqual((words as Word[]).map(w => w.id), ['custom-2']);
  assert.ok(!media.has('custom-1.jpg'));
});
test('a damaged, cut-off or foreign file adds nothing and leaves no media', async () => {
  const good = file(card(1), card(2));
  const bad = [
    '', '{}\n', 'x'.repeat(500), good.slice(0, -1), good.slice(0, good.lastIndexOf('{')),
    good.replace('"version":1', '"version":2'), good.replace('custom-2', '../custom-2'), good.replace('custom-2', 'eat'),
    good.replace(/m4a"}\n$/, 'jpg"}\n'), good.replace(/"image":"aW1n"(?=.*\n$)/, '"image":5'),
  ];
  for (const text of bad) {
    const { words, media } = await restore(text);
    assert.ok(words instanceof Error, text.slice(0, 80));
    assert.equal(media.size, 0);
  }
});
