import { STAGES, type Word, type Usage } from './domain.ts';
import { emptyPractice, type Practice } from './practiceCore.ts';
import { CARD_SIZES, PALETTES, TEXT_SIZES, type CardSize, type PaletteId, type TextSize } from './design.ts';

export type Look = 'calm' | 'soft';
export interface Preferences { palette: PaletteId; autoSpeak: boolean; look: Look; sortByUse: boolean; volume: number; speechRate: number; cardsPerPage: number; cardSize: CardSize; textSize: TextSize; showLabels: boolean; motion: boolean }
/** `minutes` and `note` are details an adult may add for the child. */
export interface PlanItem { id: string; done: boolean; minutes?: number; note?: string }
export const NOTE_LENGTH = 120;
export interface SavedData {
  words: Word[]; usage: Usage; preferences: Preferences;
  /** Ids of cards, guides and tabs (`tab-<name>`) an adult took away from the child's screens. */
  hidden: string[];
  plan: PlanItem[];
  /** Saved sentences, as word ids in order. */
  phrases: string[][];
  practice: Practice;
  /** What the adult last put on the choice board. */
  choices: string[];
}
export const SPEECH_RATES = { normal: 0.8, slow: 0.6 };
export const CARDS_PER_PAGE = [0, 6, 4]; // 0 shows all
export const defaultPreferences = (): Preferences => ({ palette: 'sage', autoSpeak: true, look: 'calm', sortByUse: false, volume: 0.7, speechRate: SPEECH_RATES.normal, cardsPerPage: 0, cardSize: 'medium', textSize: 'normal', showLabels: true, motion: true });
export const emptyData = (): SavedData => ({ words: [], usage: {}, preferences: defaultPreferences(), hidden: [], plan: [], phrases: [], practice: emptyPractice(), choices: [] });
export const STORAGE_KEY = 'communicate-together:v1';
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const isPlanItem = (item: unknown): item is PlanItem => record(item) && typeof item.id === 'string' && typeof item.done === 'boolean' &&
  (item.minutes === undefined || (Number.isSafeInteger(item.minutes) && (item.minutes as number) > 0 && (item.minutes as number) <= 120)) &&
  (item.note === undefined || (typeof item.note === 'string' && item.note.length <= NOTE_LENGTH));
const isIds = (value: unknown): value is string[] => Array.isArray(value) && value.every(id => typeof id === 'string');
const isCount = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0;
function decodePractice(value: unknown): Practice {
  if (!record(value)) throw new Error('Invalid practice');
  const { sentences, recent, counts, stars, stickers, rewards, prize } = value;
  if (![sentences, recent].every(list => Array.isArray(list) && list.every(isIds)) || !record(counts) || !Object.values(counts).every(isCount) ||
    !isCount(stars) || !isIds(stickers) || typeof rewards !== 'boolean' || (prize !== undefined && typeof prize !== 'string')) throw new Error('Invalid practice');
  return value as unknown as Practice;
}
function filename(uri: string): string {
  const name = uri.split('/').pop()!;
  if (!/^[a-zA-Z0-9_-]+\.[a-zA-Z0-9]+$/.test(name)) throw new Error('Invalid media filename');
  return name;
}
export function decodeData(raw: string | null, resolveMedia: (name: string) => string): SavedData {
  if (!raw) return emptyData();
  const data: unknown = JSON.parse(raw);
  if (!record(data) || !Array.isArray(data.words) || !record(data.usage)) throw new Error('Invalid saved data');
  const ids = new Set<string>();
  const words = data.words.map((w: unknown): Word => {
    if (!record(w) || typeof w.id !== 'string' || !w.id.startsWith('custom-') || ids.has(w.id) ||
      !STAGES.includes(w.stage as never) || typeof w.label !== 'string' || typeof w.emoji !== 'string' ||
      typeof w.imageUri !== 'string' || typeof w.audioUri !== 'string') throw new Error('Invalid saved card');
    ids.add(w.id);
    return { id: w.id, stage: w.stage as Word['stage'], label: w.label, emoji: w.emoji,
      imageUri: resolveMedia(filename(w.imageUri)), audioUri: resolveMedia(filename(w.audioUri)) };
  });
  const usage: Usage = {};
  for (const [id, count] of Object.entries(data.usage)) {
    if (typeof count !== 'number' || !Number.isSafeInteger(count) || count < 0 || ['__proto__', 'constructor', 'prototype'].includes(id)) throw new Error('Invalid usage');
    usage[id] = count;
  }
  const preferences = defaultPreferences();
  if (data.preferences !== undefined) {
    if (!record(data.preferences) || typeof data.preferences.palette !== 'string' ||
      !Object.hasOwn(PALETTES, data.preferences.palette) || typeof data.preferences.autoSpeak !== 'boolean') throw new Error('Invalid preferences');
    preferences.palette = data.preferences.palette as PaletteId;
    preferences.autoSpeak = data.preferences.autoSpeak;
    if (data.preferences.look !== undefined) {
      if (data.preferences.look !== 'calm' && data.preferences.look !== 'soft') throw new Error('Invalid preferences');
      preferences.look = data.preferences.look;
    }
    if (data.preferences.volume !== undefined) {
      const v = data.preferences.volume;
      if (typeof v !== 'number' || !Number.isFinite(v) || v < 0.1 || v > 1) throw new Error('Invalid preferences');
      preferences.volume = v;
    }
    if (data.preferences.sortByUse !== undefined) {
      if (typeof data.preferences.sortByUse !== 'boolean') throw new Error('Invalid preferences');
      preferences.sortByUse = data.preferences.sortByUse;
    }
    if (data.preferences.speechRate !== undefined) {
      if (!Object.values(SPEECH_RATES).includes(data.preferences.speechRate as number)) throw new Error('Invalid preferences');
      preferences.speechRate = data.preferences.speechRate as number;
    }
    if (data.preferences.cardsPerPage !== undefined) {
      if (!CARDS_PER_PAGE.includes(data.preferences.cardsPerPage as number)) throw new Error('Invalid preferences');
      preferences.cardsPerPage = data.preferences.cardsPerPage as number;
    }
    if (data.preferences.cardSize !== undefined) {
      if (typeof data.preferences.cardSize !== 'string' || !Object.hasOwn(CARD_SIZES, data.preferences.cardSize)) throw new Error('Invalid preferences');
      preferences.cardSize = data.preferences.cardSize as CardSize;
    }
    if (data.preferences.textSize !== undefined) {
      if (typeof data.preferences.textSize !== 'string' || !Object.hasOwn(TEXT_SIZES, data.preferences.textSize)) throw new Error('Invalid preferences');
      preferences.textSize = data.preferences.textSize as TextSize;
    }
    if (data.preferences.showLabels !== undefined) {
      if (typeof data.preferences.showLabels !== 'boolean') throw new Error('Invalid preferences');
      preferences.showLabels = data.preferences.showLabels;
    }
    if (data.preferences.motion !== undefined) {
      if (typeof data.preferences.motion !== 'boolean') throw new Error('Invalid preferences');
      preferences.motion = data.preferences.motion;
    }
  }
  // Missing in saves from older versions.
  const { hidden = [], plan = [], phrases = [], practice = emptyPractice(), choices = [] } = data;
  if (!isIds(hidden) || !isIds(choices) || !Array.isArray(phrases) || !phrases.every(isIds) ||
    !Array.isArray(plan) || !plan.every(isPlanItem)) throw new Error('Invalid saved data');
  return { words, usage, preferences, hidden, plan, phrases, practice: decodePractice(practice), choices };
}
/** Deleting a family card also removes it everywhere it was used. */
export function withoutWord(data: SavedData, id: string): SavedData {
  const { [id]: _count, ...usage } = data.usage;
  return { ...data, usage, words: data.words.filter(w => w.id !== id), hidden: data.hidden.filter(h => h !== id),
    plan: data.plan.filter(item => item.id !== id), phrases: data.phrases.filter(phrase => !phrase.includes(id)), choices: data.choices.filter(c => c !== id),
    practice: { ...data.practice, sentences: data.practice.sentences.filter(ids => !ids.includes(id)), recent: data.practice.recent.filter(ids => !ids.includes(id)) } };
}
export function encodeData(data: SavedData) {
  const normalized = { ...data, words: data.words.map(w => ({ ...w,
    imageUri: filename(w.imageUri ?? ''), audioUri: filename(w.audioUri ?? ''),
  })) };
  const raw = JSON.stringify(normalized);
  decodeData(raw, name => name);
  return raw;
}
export function createStorage(backend: { getItem(key: string): Promise<string | null>; setItem(key: string, value: string): Promise<void> }, resolveMedia: (name: string) => string) {
  let writes = Promise.resolve();
  return {
    async load(): Promise<SavedData> { return decodeData(await backend.getItem(STORAGE_KEY), resolveMedia); },
    save(data: SavedData): Promise<void> {
      const json = encodeData(data);
      writes = writes.catch(() => {}).then(() => backend.setItem(STORAGE_KEY, json));
      return writes;
    },
  };
}
