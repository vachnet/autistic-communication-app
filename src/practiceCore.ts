import type { Word } from './domain.ts';

/** Kept on the device. `sentences` are set by an adult, `recent` were made by the child, and `counts` is how often each one was finished. */
export interface Practice { sentences: string[][]; recent: string[][]; counts: Record<string, number>; stars: number; stickers: string[]; rewards: boolean; prize?: string }
export const emptyPractice = (): Practice => ({ sentences: [], recent: [], counts: {}, stars: 0, stickers: [], rewards: true });
export const STAR_GOAL = 5;
export const RECENT_LIMIT = 10;
/** Pictures that are already bundled and are not used to express anything in the practice screens. */
export const STICKERS = ['🐕', '🐈', '🐘', '🐜', '🌳', '⚽', '🧸', '🚗', '🎵', '🍎', '🍯', '🎧'];
/** Everyday requests, shown until an adult sets sentences. */
export const STARTERS = [['i', 'want', 'water'], ['i', 'go', 'toilet'], ['i', 'hurt', 'stomach'], ['i', 'eat', 'rice']];

export const sentenceKey = (ids: readonly string[]) => ids.join(' ');
export const LEVELS = 3;
/** 1: the next card is shown. 2: the child puts the cards in order. 3: extra cards are mixed in. Help fades and never comes back as a punishment. */
export const levelOf = (practice: Practice, ids: readonly string[]) => Math.min(LEVELS, (practice.counts[sentenceKey(ids)] ?? 0) + 1);

export function rememberSentence(practice: Practice, ids: string[]): Practice {
  const key = sentenceKey(ids);
  return { ...practice, recent: [ids, ...practice.recent.filter(s => sentenceKey(s) !== key)].slice(0, RECENT_LIMIT) };
}
export function finishPractice(practice: Practice, ids: readonly string[]): Practice {
  const key = sentenceKey(ids);
  return { ...practice, counts: { ...practice.counts, [key]: (practice.counts[key] ?? 0) + 1 },
    stars: practice.rewards ? Math.min(STAR_GOAL, practice.stars + 1) : practice.stars };
}
/** A full star board becomes one sticker. Nothing a child has earned is ever taken away. */
export const chooseSticker = (practice: Practice, sticker: string): Practice => ({ ...practice, stars: 0, stickers: [...practice.stickers, sticker] });
/** Three to choose from. They follow the number earned, so the choice is the same after closing the app. */
export const stickerChoices = (practice: Practice) => [0, 1, 2].map(i => STICKERS[(practice.stickers.length * 3 + i) % STICKERS.length]);

/** The cards for one round, shuffled. No two share a picture, because then either would look right. */
export function practiceCards(sentence: readonly Word[], words: readonly Word[], level: number, random = Math.random): Word[] {
  const picture = (word: Word) => word.imageUri ?? word.emoji;
  const cards = [...sentence];
  const pool = words.filter(w => sentence.some(s => s.stage === w.stage));
  while (level >= LEVELS && pool.length && cards.length < sentence.length + 2) {
    const [word] = pool.splice(Math.floor(random() * pool.length), 1);
    if (!cards.some(c => c.id === word.id || picture(c) === picture(word) || (word.label && c.label === word.label))) cards.push(word);
  }
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}
