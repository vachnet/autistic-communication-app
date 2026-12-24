import React, { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Listen } from './Activities';
import { ACTIVITIES } from './activityCore';
import { STAGES, STAGE_LABELS, canFinish, getOptions, selectWord, type Selection, type Word } from './domain';
import { LEVELS, STARTERS, STAR_GOAL, chooseSticker, finishPractice, levelOf, practiceCards, sentenceKey, stickerChoices, type Practice as PracticeData } from './practiceCore';
import { sentenceWords } from './session';
import { useTheme } from './theme';
import { Action, AdultDoor, Body, Cards, FadeIn, Notice, Picture, ScreenHeading, SmallButton, WordCard, wordName } from './ui';

const STAR = require('../assets/icons/star.png');
const STAR_OUTLINE = require('../assets/icons/star-outline.png');
const text = (sentence: Word[]) => sentence.map(wordName).join(' ');

function Stars({ count }: { count: number }) {
  const colors = useTheme();
  return <View style={s.center}>
    <View accessible accessibilityRole="image" accessibilityLabel={`ดาว ${count} จาก ${STAR_GOAL} ดวง`} style={s.row}>{Array.from({ length: STAR_GOAL }, (_, i) =>
      <Image key={i} source={i < count ? STAR : STAR_OUTLINE} style={{ width: 44, height: 44, tintColor: i < count ? colors.primary : colors.line }} />)}</View>
  </View>;
}
function Sentence({ words, level, onPress, testID }: { words: Word[]; level: number; onPress: () => void; testID: string }) {
  const colors = useTheme();
  return <Pressable testID={testID} accessibilityRole="button" onPress={onPress} style={[s.sentence, { borderColor: colors.line, backgroundColor: colors.surface }]}>
    <View style={s.row}>{words.map(word => <Picture key={word.id} word={word} size={44} />)}</View>
    <Text style={[s.sentenceText, { color: colors.ink }]}>{text(words)}</Text>
    <Text style={[s.small, { color: colors.muted }]}>ขั้น {level} จาก {LEVELS}</Text>
  </Pressable>;
}

/** Hear the sentence, then put its cards in order. A different card is named, never marked wrong, and then the next card is shown. */
function Round({ sentence, words, level, speak, cardWidth, onFinish }: { cardWidth: number; sentence: Word[]; words: Word[]; level: number; speak: (words: Word[]) => void; onFinish: () => void }) {
  const colors = useTheme();
  const [cards] = useState(() => practiceCards(sentence, words, level));
  const [placed, setPlaced] = useState(0);
  const [other, setOther] = useState<Word>();
  const next = sentence[placed];
  const help = level === 1 || !!other;
  useEffect(() => speak(sentence), []);
  const tap = (word: Word) => {
    if (word !== next) { if (!sentence.slice(0, placed).includes(word)) { setOther(word); speak([word]); } return; }
    setOther(undefined);
    if (placed + 1 === sentence.length) onFinish();
    else { setPlaced(placed + 1); speak([word]); }
  };
  return <View style={s.section}>
    <ScreenHeading>{level === 1 ? 'ฟัง แล้วแตะตาม' : 'ฟัง แล้วเรียงเอง'}</ScreenHeading>
    <View role="list" aria-label="ประโยคที่กำลังเรียง" style={s.row}>{sentence.map((word, i) => <View key={word.id} accessible role="listitem" aria-label={i < placed ? wordName(word) : `ช่องที่ ${i + 1}`}
      style={[s.slot, { borderColor: i <= placed ? colors.primary : colors.line, backgroundColor: i < placed ? colors.selected : colors.paper, borderStyle: i < placed ? 'solid' : 'dashed' }]}>
      {i < placed ? <FadeIn><Picture word={word} size={48} /></FadeIn> : <Text style={[s.slotNumber, { color: colors.muted }]}>{i + 1}</Text>}
    </View>)}</View>
    <Action testID="practice-listen" title="♫ ฟังประโยค" secondary onPress={() => speak(sentence)} />
    <Notice>{other ? `นี่คือ ${wordName(other)} · ลองแตะ ${wordName(next)}` : level === 1 ? `แตะ ${wordName(next)}` : 'แตะรูปตามลำดับที่ได้ยิน'}</Notice>
    <Cards>{cards.map((word, i) => {
      const used = sentence.slice(0, placed).includes(word);
      return <WordCard key={word.id} word={word} armed={help && word === next} note={used ? '✓' : help && word === next ? '● แตะรูปนี้' : ''} width={cardWidth} position={i + 1} onPress={() => tap(word)} />;
    })}</Cards>
  </View>;
}

function Builder({ words, cardWidth, onAdd }: { cardWidth: number; words: Word[]; onAdd: (ids: string[]) => void }) {
  const [selection, setSelection] = useState<Selection>({});
  const chosen = sentenceWords(selection);
  const stage = STAGES[chosen.length];
  const options = stage ? getOptions(stage, selection, words) : [];
  return <View style={s.section}>
    <Notice>{chosen.length ? text(chosen) : 'แตะรูปเพื่อแต่งประโยคใหม่'}</Notice>
    {chosen.length > 0 && <Action testID="practice-add" title="＋ เพิ่มประโยคนี้" disabled={!canFinish(selection)} onPress={() => { onAdd(chosen.map(w => w.id)); setSelection({}); }} />}
    {chosen.length > 0 && <Action testID="practice-clear" title="↺ เลือกใหม่" secondary onPress={() => setSelection({})} />}
    {options.length > 0 && <Body>{STAGE_LABELS[stage]}</Body>}
    <Cards>{options.map((word, i) => <WordCard key={word.id} word={word} note="" width={cardWidth} position={i + 1} onPress={() => setSelection(selectWord(selection, word))} />)}</Cards>
  </View>;
}

function AdultSide({ practice, words, own, cardWidth, onChange, onClose }: { cardWidth: number; practice: PracticeData; words: Word[]; own: Word[][]; onChange: (next: PracticeData) => void; onClose: () => void }) {
  const colors = useTheme();
  const has = (ids: string[]) => practice.sentences.some(sentence => sentenceKey(sentence) === sentenceKey(ids));
  const add = (ids: string[]) => { if (!has(ids)) onChange({ ...practice, sentences: [...practice.sentences, ids] }); };
  const title = (value: string) => <Text accessibilityRole="header" aria-level={3} style={[s.title, { color: colors.ink }]}>{value}</Text>;
  const row = (sentence: Word[], button: React.ReactNode) => <View key={sentenceKey(sentence.map(w => w.id))} style={[s.adultRow, { borderColor: colors.line, backgroundColor: colors.surface }]}>
    <Text style={[s.sentenceText, s.grow, { color: colors.ink }]}>{text(sentence)}</Text>{button}
  </View>;
  const set = practice.sentences.flatMap(ids => { const found = resolve(ids, words); return found ? [found] : []; });
  const suggestions = own.filter(sentence => !has(sentence.map(w => w.id)));
  return <View style={s.section}>
    <ScreenHeading>ตั้งแบบฝึก (ผู้ใหญ่)</ScreenHeading>
    <Body>เลือกประโยคที่เด็กได้ใช้จริงทุกวัน เริ่มจาก 2–3 ประโยคก็พอ และให้เด็กหยุดได้เสมอ</Body>
    {set.map(sentence => row(sentence, <SmallButton label={`เอา ${text(sentence)} ออก`} title="✕"
      onPress={() => onChange({ ...practice, sentences: practice.sentences.filter(ids => sentenceKey(ids) !== sentenceKey(sentence.map(w => w.id))) })} />))}
    <Action testID="practice-done" title="✓ กลับไปหน้าของเด็ก" onPress={onClose} />
    {suggestions.length > 0 && title('ประโยคที่เด็กเคยพูด')}
    {suggestions.map(sentence => row(sentence, <SmallButton label={`เพิ่ม ${text(sentence)}`} title="＋" onPress={() => add(sentence.map(w => w.id))} />))}
    {title('แต่งประโยคใหม่')}
    <Builder words={words} cardWidth={cardWidth} onAdd={add} />
    {title('ดาวและสติกเกอร์')}
    <Action testID="practice-rewards" title={practice.rewards ? '✓ เปิดอยู่ · แตะเพื่อปิด' : 'ปิดอยู่ · แตะเพื่อเปิด'} secondary={!practice.rewards} selected={practice.rewards} onPress={() => onChange({ ...practice, rewards: !practice.rewards })} />
    <Body>ถ้าดาวทำให้เด็กเครียด ปิดได้ ดาวกับสติกเกอร์ที่ได้แล้วไม่หายไป</Body>
    {practice.rewards && <>
      {title(`ครบ ${STAR_GOAL} ดาวแล้วได้ทำอะไร`)}
      <Body>ไม่เลือกก็ได้ เลือกสิ่งที่ทำได้ทันที แตะซ้ำเพื่อยกเลิก</Body>
      <Cards>{ACTIVITIES.map(word => { const on = practice.prize === word.id; return <WordCard key={word.id} word={word} armed={on} note={on ? '✓ เลือกไว้' : ''} width={cardWidth}
        onPress={() => onChange({ ...practice, prize: on ? undefined : word.id })} />; })}</Cards>
    </>}
  </View>;
}
/** A sentence is left out when one of its cards is gone. */
const resolve = (ids: string[], words: Word[]) => { const found = ids.flatMap(id => words.find(w => w.id === id) ?? []); return found.length === ids.length ? found : undefined; };

export default function Practice({ practice, phrases, words, cardWidth, speak, stop, onChange, toTop }: {
  practice: PracticeData; phrases: string[][]; words: Word[]; cardWidth: number; speak: (words: Word[]) => void; stop: () => void; onChange: (next: PracticeData) => void; toTop: () => void;
}) {
  const colors = useTheme();
  const [screen, setScreen] = useState<'home' | 'adult' | 'listen' | 'round' | 'finished'>('home');
  const [current, setCurrent] = useState<Word[]>([]);
  const [round, setRound] = useState(0);
  useEffect(toTop, [screen, round]);
  const list = (sentences: string[][]) => sentences.flatMap(ids => { const found = resolve(ids, words); return found ? [found] : []; });
  const set = list(practice.sentences.length ? practice.sentences : STARTERS);
  const known = new Set(set.map(sentence => sentenceKey(sentence.map(w => w.id))));
  const own = list([...phrases, ...practice.recent]).filter((sentence, i, all) => all.findIndex(other => text(other) === text(sentence) && other.length === sentence.length) === i);
  const ownOnly = own.filter(sentence => !known.has(sentenceKey(sentence.map(w => w.id))));
  const level = (sentence: Word[]) => levelOf(practice, sentence.map(w => w.id));
  const all = [...set, ...ownOnly];
  // The least practised comes next, and the one just finished waits.
  const count = (sentence: Word[]) => practice.counts[sentenceKey(sentence.map(w => w.id))] ?? 0;
  const justDone = (sentence: Word[]) => Number(text(sentence) === text(current));
  const suggested = [...all].sort((a, b) => justDone(a) - justDone(b) || count(a) - count(b))[0];
  const start = (sentence: Word[]) => { stop(); setCurrent(sentence); setRound(round + 1); setScreen('round'); };
  const home = () => { stop(); setScreen('home'); };
  const full = practice.rewards && practice.stars >= STAR_GOAL;
  const prize = ACTIVITIES.find(w => w.id === practice.prize);
  const back = <Action testID="practice-back" title="กลับไปหน้าฝึก" secondary onPress={home} />;

  if (screen === 'adult') return <AdultSide cardWidth={cardWidth} practice={practice} words={words} own={own} onChange={onChange} onClose={home} />;
  if (screen === 'listen') return <View style={s.section}>{back}<Listen words={words.filter(w => !w.tags?.includes('body'))} speak={speak} cardWidth={cardWidth} /></View>;
  if (screen === 'round') return <View style={s.section}>{back}
    <Round key={round} cardWidth={cardWidth} sentence={current} words={words} level={level(current)} speak={speak} onFinish={() => { onChange(finishPractice(practice, current.map(w => w.id))); speak(current); setScreen('finished'); }} />
  </View>;
  const stickers = <>
    <Notice>★ ครบ {STAR_GOAL} ดาวแล้ว เลือกสติกเกอร์ 1 อัน</Notice>
    <View style={s.row}>{stickerChoices(practice).map((sticker, i) => <Pressable key={sticker} testID={`sticker-${i}`} accessibilityRole="button" accessibilityLabel={`สติกเกอร์ ${i + 1}`}
      onPress={() => onChange(chooseSticker(practice, sticker))} style={[s.sticker, { borderColor: colors.primary, backgroundColor: colors.surface }]}><Picture word={{ emoji: sticker }} size={72} /></Pressable>)}</View>
    {prize && <View style={s.center}><Body>{`ได้ทำสิ่งนี้แล้ว: ${wordName(prize)}`}</Body><Picture word={prize} size={96} /></View>}
  </>;
  if (screen === 'finished') return <View style={s.section}>
    <ScreenHeading>พูดครบประโยคแล้ว</ScreenHeading>
    <Sentence testID="practice-again" words={current} level={level(current)} onPress={() => speak(current)} />
    {practice.rewards && <FadeIn><Stars count={practice.stars} /></FadeIn>}
    {full ? stickers : <Action testID="practice-next" title="ประโยคต่อไป" onPress={() => start(suggested)} />}
    <Action testID="practice-back" title="พอแล้ว" secondary onPress={home} />
  </View>;
  return <View style={s.section}>
    <ScreenHeading>ฝึกพูด</ScreenHeading>
    {practice.rewards && <Stars count={practice.stars} />}
    {full ? stickers : suggested && <Action testID="practice-start" title="▶ เริ่มฝึก" onPress={() => start(suggested)} />}
    <Text accessibilityRole="header" aria-level={3} style={[s.title, { color: colors.ink }]}>{practice.sentences.length ? 'ประโยคที่ตั้งไว้ให้' : 'ประโยคที่ใช้บ่อย'}</Text>
    {set.map((sentence, i) => <Sentence key={i} testID={`practice-set-${i}`} words={sentence} level={level(sentence)} onPress={() => start(sentence)} />)}
    {ownOnly.length > 0 && <Text accessibilityRole="header" aria-level={3} style={[s.title, { color: colors.ink }]}>ประโยคที่ฉันเคยพูด</Text>}
    {ownOnly.map((sentence, i) => <Sentence key={i} testID={`practice-own-${i}`} words={sentence} level={level(sentence)} onPress={() => start(sentence)} />)}
    <Action testID="practice-find" title="👂 ฟังแล้วหาภาพ" secondary onPress={() => { stop(); setScreen('listen'); }} />
    {practice.rewards && practice.stickers.length > 0 && <>
      <Text accessibilityRole="header" aria-level={3} style={[s.title, { color: colors.ink }]}>สติกเกอร์ของฉัน</Text>
      <View accessible accessibilityRole="image" accessibilityLabel={`สติกเกอร์ ${practice.stickers.length} อัน`} style={s.row}>{practice.stickers.map((sticker, i) => <Picture key={i} word={{ emoji: sticker }} size={48} />)}</View>
    </>}
    <AdultDoor testID="practice-edit" title="ตั้งแบบฝึก" onOpen={() => { stop(); setScreen('adult'); }} />
  </View>;
}
const s = StyleSheet.create({
  section: { gap: 14 }, title: { fontSize: 20, fontWeight: '800', marginTop: 8 }, center: { alignItems: 'center', gap: 10 }, grow: { flex: 1 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, small: { fontSize: 15 },
  sentence: { borderWidth: 1.5, borderRadius: 16, padding: 14, gap: 8 }, sentenceText: { fontSize: 20, fontWeight: '700' },
  adultRow: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1.5, borderRadius: 16, padding: 10 },
  slot: { width: 64, height: 64, borderWidth: 2, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }, slotNumber: { fontSize: 20, fontWeight: '700' },
  sticker: { borderWidth: 2, borderRadius: 20, padding: 10 },
});
