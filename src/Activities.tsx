import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ACTIVITIES, GUIDES, NONE, listenRound, type Guide } from './activityCore';
import type { Word } from './domain';
import { useTheme } from './theme';
import { Action, Body, Cards, FadeIn, Notice, Picture, ScreenHeading, WordCard, wordName } from './ui';

interface Common { speak: (words: Word[]) => void; cardWidth: number }

/** The adult picks two to four real options; the child chooses one, or none. */
function Choice({ words, speak, cardWidth }: Common & { words: Word[] }) {
  const [picked, setPicked] = useState<Word[]>([]);
  const [offered, setOffered] = useState(false);
  const [chosen, setChosen] = useState<string>();
  if (offered) return <View style={s.section}>
    <ScreenHeading>อยากได้อะไร</ScreenHeading>
    <Body>แตะเพื่อเลือก เปลี่ยนใจได้เสมอ</Body>
    <Cards>{[...picked, NONE].map(word => <WordCard key={word.id} word={word} armed={chosen === word.id} note={chosen === word.id ? '✓ เลือกอันนี้' : ''} width={cardWidth}
      onPress={() => { setChosen(word.id); speak([word]); }} />)}</Cards>
    <Action testID="choice-change" title="เปลี่ยนตัวเลือก" secondary onPress={() => { setOffered(false); setChosen(undefined); }} />
  </View>;
  return <View style={s.section}>
    <ScreenHeading>เตรียมตัวเลือก</ScreenHeading>
    <Body>ผู้ใหญ่แตะ 2–4 อย่างที่ให้ได้จริงตอนนี้ แล้วส่งให้เด็กเลือก</Body>
    <Action testID="choice-offer" title={`ให้เลือก (${picked.length} อย่าง)`} disabled={picked.length < 2} onPress={() => setOffered(true)} />
    <Cards>{words.map((word, i) => {
      const on = picked.some(p => p.id === word.id);
      return <WordCard key={word.id} word={word} armed={on} note={on ? '✓ เลือกไว้' : ''} width={cardWidth} position={i + 1}
        onPress={() => setPicked(on ? picked.filter(p => p.id !== word.id) : picked.length < 4 ? [...picked, word] : picked)} />;
    })}</Cards>
  </View>;
}

/** Hear a word, find its picture. No score, no clock, and a different picture is named rather than marked wrong. */
function Listen({ words, speak, cardWidth }: Common & { words: Word[] }) {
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

export default function Activities({ words, speak, stop, autoSpeak, cardWidth }: Common & { words: Word[]; stop: () => void; autoSpeak: boolean }) {
  const colors = useTheme();
  const [open, setOpen] = useState<'choice' | 'listen' | Guide>();
  const close = () => { stop(); setOpen(undefined); };
  if (open) return <View style={s.section}>
    <Action testID="activities-back" title="กลับไปกิจกรรมทั้งหมด" secondary onPress={close} />
    {open === 'choice' ? <Choice words={[...words.filter(w => w.stage === 'object' && !w.tags?.includes('body')), ...ACTIVITIES]} speak={speak} cardWidth={cardWidth} />
      : open === 'listen' ? <Listen words={words.filter(w => !w.tags?.includes('body'))} speak={speak} cardWidth={cardWidth} />
      : <Steps guide={open} speak={speak} autoSpeak={autoSpeak} onDone={close} />}
  </View>;
  const card = (id: string, emoji: string, label: string, next: 'choice' | 'listen' | Guide) =>
    <WordCard key={id} word={{ id, emoji, label, stage: 'object' }} note="" width={cardWidth} onPress={() => { stop(); setOpen(next); }} />;
  return <View style={s.section}>
    <ScreenHeading>กิจกรรม</ScreenHeading>
    <Cards>{card('choice', '🤲', 'เลือกที่ชอบ', 'choice')}{card('listen', '👂', 'ฟังแล้วหาภาพ', 'listen')}</Cards>
    {([['ทำทีละขั้น', false], ['เรื่องเล่าก่อนเจอของจริง', true]] as const).map(([title, story]) => <View key={title} style={s.section}>
      <Text accessibilityRole="header" aria-level={3} style={[s.title, { color: colors.ink }]}>{title}</Text>
      <Cards>{GUIDES.filter(g => g.story === story).map(g => card(g.card.id, g.card.emoji, g.card.label, g))}</Cards>
    </View>)}
  </View>;
}
const s = StyleSheet.create({
  section: { gap: 14 }, title: { fontSize: 20, fontWeight: '800', marginTop: 8 }, count: { fontSize: 17 },
  step: { borderWidth: 1.5, borderRadius: 24, padding: 24, gap: 18, alignItems: 'center' }, stepText: { fontSize: 26, lineHeight: 42, fontWeight: '700', textAlign: 'center' },
});
