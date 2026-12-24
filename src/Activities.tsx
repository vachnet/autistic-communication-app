import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ACTIVITIES, CALM, FEELINGS, GUIDES, NONE, listenRound, needsHelp, type Guide } from './activityCore';
import { SEED_WORDS, type Word } from './domain';
import { useTheme } from './theme';
import { Action, Body, Cards, FadeIn, Notice, Picture, ScreenHeading, WordCard, wordName } from './ui';

interface Common { speak: (words: Word[]) => void; cardWidth: number }

const SAY = (id: string) => SEED_WORDS.find(w => w.id === id)!;
const WANT = [SAY('i'), SAY('want')];
/** What was chosen, as the whole sentence, so the child can show it and say it again. */
function Said({ words, speak }: { words: Word[]; speak: (words: Word[]) => void }) {
  const colors = useTheme();
  return <Pressable testID="said" accessibilityRole="button" accessibilityLiveRegion="polite" onPress={() => speak(words)} style={[s.said, { borderColor: colors.primary, backgroundColor: colors.selected }]}>
    <View style={s.strip}>{words.map(word => <Picture key={word.id} word={word} size={44} />)}</View>
    <Text style={[s.saidText, { color: colors.ink }]}>{words.map(wordName).join(' ')} ♫</Text>
  </Pressable>;
}
/** The adult picks two to four real options once; the child then finds them ready, and each choice is said as a sentence. */
function Choice({ words, saved, onSave, speak, cardWidth }: Common & { words: Word[]; saved: string[]; onSave: (ids: string[]) => void }) {
  const picked = saved.flatMap(id => words.find(w => w.id === id) ?? []);
  const [offered, setOffered] = useState(picked.length >= 2);
  const [chosen, setChosen] = useState<Word>();
  const say = (word: Word) => word === NONE ? [NONE] : [...WANT, word];
  if (offered) return <View style={s.section}>
    <ScreenHeading>อยากได้อะไร</ScreenHeading>
    {chosen ? <Said words={say(chosen)} speak={speak} /> : <Body>แตะเพื่อเลือก เปลี่ยนใจได้เสมอ</Body>}
    <Cards>{[...picked, NONE].map(word => <WordCard key={word.id} word={word} armed={chosen === word} note={chosen === word ? '✓ เลือกอันนี้' : ''} width={cardWidth}
      onPress={() => { setChosen(word); speak(say(word)); }} />)}</Cards>
    <Action testID="choice-change" title="เปลี่ยนตัวเลือก (ผู้ใหญ่)" secondary onPress={() => { setOffered(false); setChosen(undefined); }} />
  </View>;
  return <View style={s.section}>
    <ScreenHeading>เตรียมตัวเลือก</ScreenHeading>
    <Body>ผู้ใหญ่แตะ 2–4 อย่างที่ให้ได้จริงตอนนี้ แล้วส่งให้เด็กเลือก</Body>
    <Action testID="choice-offer" title={`ให้เลือก (${picked.length} อย่าง)`} disabled={picked.length < 2} onPress={() => setOffered(true)} />
    <Cards>{words.map((word, i) => {
      const on = picked.includes(word);
      const ids = picked.map(p => p.id);
      return <WordCard key={word.id} word={word} armed={on} note={on ? '✓ เลือกไว้' : ''} width={cardWidth} position={i + 1}
        onPress={() => onSave(on ? ids.filter(id => id !== word.id) : ids.length < 4 ? [...ids, word.id] : ids)} />;
    })}</Cards>
  </View>;
}

/** Name a feeling, then ask for something that may help. Every feeling is accepted, and asking for help is optional. */
function Feelings({ speak, cardWidth }: Common) {
  const [feeling, setFeeling] = useState<Word>();
  const [help, setHelp] = useState<Word>();
  const say = (word: Word, extra?: Word) => [WANT[0], word, ...extra ? [extra] : []];
  if (!feeling) return <View style={s.section}>
    <ScreenHeading>ตอนนี้รู้สึกอย่างไร</ScreenHeading>
    <Body>แตะรูปที่ตรงกับตอนนี้ ทุกความรู้สึกบอกได้</Body>
    <Cards>{FEELINGS.map((word, i) => <WordCard key={word.id} word={word} note="" width={cardWidth} position={i + 1} onPress={() => { setFeeling(word); speak(say(word)); }} />)}</Cards>
  </View>;
  return <View style={s.section}>
    <ScreenHeading>{needsHelp(feeling) ? 'อะไรช่วยได้' : 'บอกให้คนอื่นรู้ได้เลย'}</ScreenHeading>
    <Said words={say(feeling, help)} speak={speak} />
    {needsHelp(feeling) && <Cards>{CALM.map(word => <WordCard key={word.id} word={word} armed={help === word} note={help === word ? '✓ เลือกอันนี้' : ''} width={cardWidth}
      onPress={() => { setHelp(word); speak(say(feeling, word)); }} />)}</Cards>}
    <Action testID="feeling-change" title="เลือกความรู้สึกใหม่" secondary onPress={() => { setFeeling(undefined); setHelp(undefined); }} />
  </View>;
}

/** Hear a word, find its picture. No score, no clock, and a different picture is named rather than marked wrong. */
export function Listen({ words, speak, cardWidth }: Common & { words: Word[] }) {
  const [round, setRound] = useState(() => listenRound(words));
  const [tapped, setTapped] = useState<Word>();
  const { target, options } = round;
  useEffect(() => { if (target) speak([target]); }, [round]);
  if (!target) return <Notice>ต้องเปิดบัตรคำอย่างน้อย 2 ใบก่อน</Notice>;
  const found = tapped?.id === target.id;
  return <View style={s.section}>
    <ScreenHeading>ฟังแล้วหาภาพ</ScreenHeading>
    <Notice>{!tapped ? 'แตะรูปที่ได้ยิน' : found ? `✓ ใช่ นี่คือ ${wordName(target)}` : `นี่คือ ${wordName(tapped)}`}</Notice>
    <Action testID="listen-again" title="♫ ฟังอีกครั้ง" secondary onPress={() => speak([target])} />
    <Cards>{options.map((word, i) => <FadeIn key={`${target.id}-${word.id}`}><WordCard word={word} armed={tapped?.id === word.id} note={found && word === target ? '✓ เจอแล้ว' : ''} width={cardWidth} position={i + 1}
      onPress={() => { setTapped(word); speak([word]); }} /></FadeIn>)}</Cards>
    <Action testID="listen-next" title="คำต่อไป" secondary={!found} onPress={() => { setTapped(undefined); setRound(listenRound(words, target.id)); }} />
  </View>;
}

export function Steps({ guide, speak, autoSpeak, onDone }: Pick<Common, 'speak'> & { guide: Guide; autoSpeak: boolean; onDone: () => void }) {
  const colors = useTheme();
  const [index, setIndex] = useState(0);
  const step = guide.steps[index];
  const last = index === guide.steps.length - 1;
  useEffect(() => { if (autoSpeak) speak([step]); }, [index]);
  return <View style={s.section}>
    <ScreenHeading>{guide.card.label}</ScreenHeading>
    {/* The whole way at once: what is finished, where we are, and how much is left. */}
    <View aria-hidden style={s.strip}>{guide.steps.map((other, i) => <View key={other.id} style={[s.mini, { borderColor: i === index ? colors.primary : 'transparent' }]}>
      <Picture word={other} size={30} /><Text style={[s.miniMark, { color: colors.primary }]}>{i < index ? '✓' : ' '}</Text></View>)}</View>
    <Text style={[s.count, { color: colors.muted }]}>{guide.story ? 'หน้า' : 'ขั้นที่'} {index + 1} จาก {guide.steps.length}</Text>
    <View style={[s.step, { backgroundColor: colors.surface, borderColor: colors.line }]}>
      <FadeIn key={step.id}><Picture word={step} size={150} /></FadeIn>
      <Text accessibilityLiveRegion="polite" style={[s.stepText, { color: colors.ink }]}>{step.label}</Text>
    </View>
    <Action testID="step-next" title={last ? '✓ เสร็จแล้ว' : 'ต่อไป'} onPress={() => last ? onDone() : setIndex(index + 1)} />
    <Action testID="step-speak" title="♫ ฟังอีกครั้ง" secondary onPress={() => speak([step])} />
    {index > 0 && <Action testID="step-back" title="ย้อนกลับ" secondary onPress={() => setIndex(index - 1)} />}
  </View>;
}

type Open = 'choice' | 'feelings' | Guide;
export default function Activities({ words, choices, onChoices, speak, stop, autoSpeak, cardWidth, toTop }: Common & {
  words: Word[]; choices: string[]; onChoices: (ids: string[]) => void; stop: () => void; autoSpeak: boolean; toTop: () => void;
}) {
  const colors = useTheme();
  const [open, setOpen] = useState<Open>();
  useEffect(toTop, [open]);
  const close = () => { stop(); setOpen(undefined); };
  if (open) return <View style={s.section}>
    <Action testID="activities-back" title="กลับไปกิจกรรมทั้งหมด" secondary onPress={close} />
    {open === 'choice' ? <Choice words={[...words.filter(w => w.stage === 'object' && !w.tags?.includes('body')), ...ACTIVITIES]} saved={choices} onSave={onChoices} speak={speak} cardWidth={cardWidth} />
      : open === 'feelings' ? <Feelings speak={speak} cardWidth={cardWidth} />
      : <Steps guide={open} speak={speak} autoSpeak={autoSpeak} onDone={close} />}
  </View>;
  const card = (id: string, emoji: string, label: string, next: Open) =>
    <WordCard key={id} word={{ id, emoji, label, stage: 'object' }} note="" width={cardWidth} onPress={() => { stop(); setOpen(next); }} />;
  const section = (title: string, cards: React.ReactNode) => <View style={s.section}>
    <Text accessibilityRole="header" aria-level={3} style={[s.title, { color: colors.ink }]}>{title}</Text>
    <Cards>{cards}</Cards>
  </View>;
  const guides = (story: boolean) => GUIDES.filter(g => g.story === story).map(g => card(g.card.id, g.card.emoji, g.card.label, g));
  return <View style={s.section}>
    <ScreenHeading>กิจกรรม</ScreenHeading>
    {section('บอกคนอื่น', <>{card('feelings', '😊', 'รู้สึกอย่างไร', 'feelings')}{card('choice', '🤲', 'อยากได้อะไร', 'choice')}</>)}
    {section('ทำเองทีละขั้น', guides(false))}
    {section('รู้ก่อนเจอของจริง', guides(true))}
  </View>;
}
const s = StyleSheet.create({
  section: { gap: 14 }, title: { fontSize: 20, fontWeight: '800', marginTop: 8 }, count: { fontSize: 17 },
  step: { borderWidth: 1.5, borderRadius: 24, padding: 24, gap: 18, alignItems: 'center' }, stepText: { fontSize: 26, lineHeight: 42, fontWeight: '700', textAlign: 'center' },
  strip: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 }, mini: { alignItems: 'center', borderWidth: 2, borderRadius: 12, padding: 4 }, miniMark: { fontSize: 14, lineHeight: 18, fontWeight: '800' },
  said: { borderWidth: 2, borderRadius: 20, padding: 14, gap: 8, alignItems: 'center' }, saidText: { fontSize: 24, lineHeight: 38, fontWeight: '800', textAlign: 'center' },
});
