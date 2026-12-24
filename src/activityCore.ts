import { SEED_WORDS, type Usage, type Word } from './domain.ts';
import type { PlanItem } from './storageCore.ts';

/** Pictures outside the sentence rules. They are Words so the same card and voice code shows and speaks them. */
const cards = (group: string, rows: readonly (readonly [string, string, string])[]): Word[] =>
  rows.map(([id, emoji, label]) => ({ id: `${group}-${id}`, emoji, label, stage: 'object' }));

export const ACTIVITIES = cards('act', [
  ['wake', '⏰', 'ตื่นนอน'], ['toilet', '🚻', 'เข้าห้องน้ำ'], ['brush', '🪥', 'แปรงฟัน'], ['bath', '🛁', 'อาบน้ำ'],
  ['dress', '👕', 'แต่งตัว'], ['eat', '🍽️', 'กินข้าว'], ['car', '🚗', 'ขึ้นรถ'], ['school', '🏫', 'ไปโรงเรียน'],
  ['study', '✏️', 'เรียน'], ['play', '🧸', 'เล่น'], ['read', '📖', 'อ่านหนังสือ'], ['draw', '🖍️', 'วาดรูป'],
  ['music', '🎵', 'ฟังเพลง'], ['tv', '📺', 'ดูการ์ตูน'], ['park', '🌳', 'ไปสวน'], ['shop', '🛒', 'ไปซื้อของ'],
  ['doctor', '🩺', 'ไปหาหมอ'], ['haircut', '✂️', 'ตัดผม'], ['rest', '🧘', 'พัก'], ['home', '🏠', 'กลับบ้าน'], ['sleep', '😴', 'นอน'],
]);
export const CALM = cards('calm', [
  ['break', '🧘', 'ขอพักก่อน'], ['quiet', '🤫', 'ขอเงียบ\u00a0ๆ'], ['alone', '🙅', 'ขออยู่คนเดียว'], ['hug', '🤗', 'ขอกอดหน่อย'],
  ['headphones', '🎧', 'ขอหูฟัง'], ['water', '💧', 'ขอน้ำ'],
]);
export const NONE = cards('choice', [['none', '🙅', 'ไม่เอาเลย']])[0];
export const TIME_UP = cards('timer', [['end', '⏰', 'หมดเวลาแล้ว']])[0];

export interface Guide { card: Word; story: boolean; steps: Word[] }
const guide = (id: string, emoji: string, title: string, story: boolean, steps: readonly (readonly [string, string])[]): Guide => ({
  card: cards('guide', [[id, emoji, title]])[0], story, steps: cards(id, steps.map(([picture, text], i) => [String(i + 1), picture, text] as const)),
});
export const GUIDES: Guide[] = [
  guide('wash', '🧼', 'ล้างมือ', false, [['🚰', 'เปิดน้ำ ให้มือเปียก'], ['🧼', 'ถูสบู่ให้ทั่วมือ'], ['mulberry:wash_hands', 'ล้างฟองออก แล้วปิดน้ำ'], ['mulberry:dry_hands', 'เช็ดมือให้แห้ง']]),
  guide('brush', '🪥', 'แปรงฟัน', false, [['🪥', 'หยิบแปรงสีฟัน'], ['mulberry:toothpaste', 'บีบยาสีฟันนิดเดียว'], ['mulberry:brush_teeth', 'แปรงฟันบนและฟันล่าง'], ['💧', 'บ้วนปาก'], ['🚰', 'ล้างแปรงแล้วเก็บ']]),
  guide('toilet', '🚽', 'เข้าห้องน้ำ', false, [['🚻', 'เดินไปห้องน้ำ'], ['👖', 'ถอดกางเกงลง'], ['mulberry:toilet_go', 'นั่งบนชักโครก'], ['🧻', 'เช็ดให้สะอาด'], ['👖', 'ใส่กางเกง'], ['mulberry:flush_toilet', 'กดน้ำ'], ['mulberry:wash_hands', 'ล้างมือ']]),
  guide('dress', '👕', 'แต่งตัว', false, [['🩲', 'ใส่กางเกงใน'], ['👕', 'ใส่เสื้อ'], ['👖', 'ใส่กางเกง'], ['🧦', 'ใส่ถุงเท้า'], ['👟', 'ใส่รองเท้า']]),
  // Stories describe what may happen and what the child may do. They never say how the child must feel or behave.
  guide('doctor', '🩺', 'ไปหาหมอ', true, [['🚗', 'วันนี้เราจะไปหาหมอ'], ['⏳', 'เราอาจต้องนั่งรอก่อน เอาของเล่นไปด้วยได้'], ['🩺', 'หมออาจฟังเสียงหัวใจ และดูในปาก'], ['✋', 'ถ้าเจ็บหรือกลัว เราบอกให้หยุดพักได้'], ['🏠', 'ตรวจเสร็จแล้ว เรากลับบ้าน']]),
  guide('haircut', '✂️', 'ตัดผม', true, [['💺', 'เรานั่งบนเก้าอี้ มีผ้าคลุมตัว'], ['✂️', 'ช่างใช้กรรไกรตัดผม เราอาจได้ยินเสียง'], ['🎧', 'ถ้าเสียงดัง เราใส่หูฟังได้'], ['✋', 'ถ้าไม่สบายตัว เราขอพักได้'], ['😊', 'ตัดเสร็จแล้ว เราลุกได้']]),
  guide('noise', '🔊', 'เสียงดัง', true, [['🔊', 'บางครั้งมีเสียงดังโดยที่เราไม่รู้ก่อน'], ['😨', 'บางคนตกใจ บางคนไม่ชอบ เป็นเรื่องปกติ'], ['🙉', 'เราปิดหู หรือใส่หูฟังได้'], ['🚶', 'เราเดินไปที่เงียบ ๆ กับผู้ใหญ่ได้'], ['🧘', 'เราพักได้นานเท่าที่ต้องการ']]),
  guide('change', '🔄', 'แผนเปลี่ยน', true, [['📅', 'วันนี้เรามีแผนไว้แล้ว'], ['🔄', 'บางครั้งแผนก็เปลี่ยน เช่น ฝนตก เลยไปสวนไม่ได้'], ['😢', 'เราอาจเสียใจหรือโกรธ เราบอกผู้ใหญ่ได้'], ['🤲', 'เราช่วยกันเลือกอย่างอื่นทำแทนได้']]),
];

/** What a feeling is said with, and whether something may help with it. Being happy needs no help. */
export const FEELINGS = SEED_WORDS.filter(w => w.tags?.includes('feeling'));
export const needsHelp = (feeling: Word) => feeling.id !== 'happy';

/** The steps or story that go with an activity in the day plan. */
export const guideFor = (activityId: string) => GUIDES.find(g => g.card.id === activityId.replace(/^act-/, 'guide-'));

/** The first thing still to do and the one after it, as positions in the plan. */
export const nowAndNext = (plan: readonly PlanItem[]) => plan.flatMap((item, i) => item.done ? [] : [i]).slice(0, 2);

/** One listening question. No two options share a picture, because then either answer would be right. */
export function listenRound(words: readonly Word[], last?: string, random = Math.random, size = 3) {
  const pool = [...words];
  const options: Word[] = [];
  while (pool.length && options.length < size) {
    const [word] = pool.splice(Math.floor(random() * pool.length), 1);
    if (!options.some(o => (o.imageUri ?? o.emoji) === (word.imageUri ?? word.emoji) || (word.label && o.label === word.label))) options.push(word);
  }
  const targets = options.filter(o => o.id !== last);
  return { options, target: targets[Math.floor(random() * targets.length)] };
}

/** Counts of chosen words, most used first. A record of use, never a score. */
export function wordReport(words: readonly Word[], usage: Usage) {
  return words.filter(w => usage[w.id]).map(word => ({ word, count: usage[word.id] })).sort((a, b) => b.count - a.count);
}
