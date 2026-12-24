import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ACTIVITIES, nowAndNext } from './activityCore';
import type { Word } from './domain';
import type { PlanItem } from './storageCore';
import { useTheme } from './theme';
import { Action, Body, Cards, FadeIn, Notice, Picture, ScreenHeading, WordCard, wordName } from './ui';

export interface RunningTimer { endsAt: number; minutes: number }
const BLOCKS = 10;
/** Ten blocks that go out one at a time: how much time is left can be seen without reading or a moving clock. */
function VisualTimer({ timer, onChange }: { timer?: RunningTimer; onChange: (next?: RunningTimer) => void }) {
  const colors = useTheme();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!timer) return;
    setNow(Date.now());
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(tick);
  }, [timer]);
  const left = timer ? Math.max(0, timer.endsAt - now) : 0;
  const blocks = timer ? Math.min(BLOCKS, Math.ceil(left / (timer.minutes * 60000) * BLOCKS)) : 0;
  const text = !left ? 'หมดเวลาแล้ว' : left <= 60000 ? 'เหลือไม่ถึง 1 นาที' : `เหลือประมาณ ${Math.ceil(left / 60000)} นาที`;
  return <View role="group" aria-label="จับเวลา" style={s.section}>
    <Text accessibilityRole="header" aria-level={3} style={[s.title, { color: colors.ink }]}>จับเวลา</Text>
    {timer ? <>
      <View accessible accessibilityRole="image" accessibilityLabel={text} style={s.blocks}>{Array.from({ length: BLOCKS }, (_, i) =>
        <View key={i} style={[s.block, { borderColor: colors.primary }, i < blocks && { backgroundColor: colors.primary }]} />)}</View>
      <Text testID="timer-text" style={[s.timerText, { color: colors.ink }]}>{text}</Text>
      <Action testID="timer-stop" title={left ? 'เลิกจับเวลา' : 'ตกลง'} secondary onPress={() => onChange(undefined)} />
    </> : <View style={s.row}>{[1, 3, 5, 10].map(minutes => <View key={minutes} style={s.grow}>
      <Action testID={`timer-${minutes}`} title={`${minutes} นาที`} secondary onPress={() => onChange({ minutes, endsAt: Date.now() + minutes * 60000 })} />
    </View>)}</View>}
  </View>;
}

export default function Today({ plan, words, onChange, speak, cardWidth, timer, onTimer }: {
  plan: PlanItem[]; words: Word[]; onChange: (next: PlanItem[]) => void; speak: (words: Word[]) => void; cardWidth: number;
  timer?: RunningTimer; onTimer: (next?: RunningTimer) => void;
}) {
  const colors = useTheme();
  const [editing, setEditing] = useState(false);
  const choices = [...ACTIVITIES, ...words];
  // A family card can be missing (the web demo does not keep them): leave its item out instead of showing a hole.
  const items = plan.flatMap(item => { const word = choices.find(w => w.id === item.id); return word ? [{ ...item, word }] : []; });
  const save = (next: PlanItem[]) => onChange(next.map(({ id, done }) => ({ id, done })));
  const setDone = (index: number, done: boolean) => save(items.map((item, i) => i === index ? { ...item, done } : item));

  if (editing) return <View style={s.section}>
    <ScreenHeading>จัดตาราง</ScreenHeading>
    <Body>แตะรูปด้านล่างเพื่อเพิ่ม เริ่มจาก 2–4 อย่างก็พอ</Body>
    {items.map(({ word }, i) => <View key={i} style={[s.item, { borderColor: colors.line, backgroundColor: colors.surface }]}>
      <Picture word={word} size={44} />
      <Text style={[s.itemText, { color: colors.ink }]}>{i + 1}. {wordName(word)}</Text>
      {i > 0 && <Small label={`เลื่อน ${wordName(word)} ขึ้น`} title="▲" onPress={() => save(items.map((item, j) => j === i - 1 ? items[i] : j === i ? items[i - 1] : item))} />}
      <Small label={`เอา ${wordName(word)} ออก`} title="✕" onPress={() => save(items.filter((_, j) => j !== i))} />
    </View>)}
    <Action testID="plan-done" title="✓ ใช้ตารางนี้" onPress={() => setEditing(false)} />
    <Cards>{choices.map((word, i) => <WordCard key={word.id} word={word} note="＋ เพิ่ม" width={cardWidth} position={i + 1} onPress={() => save([...items, { id: word.id, done: false }])} />)}</Cards>
  </View>;

  const [now, next] = nowAndNext(items);
  return <View style={s.section}>
    <ScreenHeading>วันนี้</ScreenHeading>
    {!items.length ? <Notice>ยังไม่มีตารางวันนี้ ผู้ใหญ่ช่วยจัดให้ได้</Notice> : now === undefined ? <Notice>✓ ทำครบแล้ว</Notice> : <>
      <View style={s.board}>{[now, next].map((index, i) => index !== undefined && <View key={i} style={{ gap: 6 }}>
        <Text style={[s.title, { color: i ? colors.muted : colors.primary }]}>{i ? 'ต่อไป' : 'ตอนนี้'}</Text>
        <FadeIn key={`${index}-${items[index].id}`}><WordCard word={items[index].word} armed={!i} note="♫ ฟัง" width={cardWidth} onPress={() => speak([items[index].word])} /></FadeIn>
      </View>)}</View>
      <Action testID="plan-next" title="✓ ทำเสร็จแล้ว" onPress={() => setDone(now, true)} />
    </>}
    {items.map(({ word, done }, i) => <Pressable key={i} testID={`plan-${i}`} accessibilityRole="button" aria-pressed={done} accessibilityState={{ selected: done }}
      accessibilityLabel={`${wordName(word)} ${done ? '✓ ทำแล้ว' : ''}`} onPress={() => setDone(i, !done)}
      style={[s.item, { borderColor: i === now ? colors.primary : colors.line, backgroundColor: done ? colors.soft : colors.surface }]}>
      <Picture word={word} size={44} />
      <Text style={[s.itemText, { color: colors.ink }]}>{wordName(word)}</Text>
      <Text style={[s.doneText, { color: colors.primary }]}>{done ? '✓ ทำแล้ว' : ''}</Text>
    </Pressable>)}
    {items.some(item => item.done) && <Action testID="plan-restart" title="↺ เริ่มวันใหม่" secondary onPress={() => save(items.map(item => ({ ...item, done: false })))} />}
    <Action testID="plan-edit" title="จัดตาราง (สำหรับผู้ใหญ่)" secondary onPress={() => setEditing(true)} />
    <VisualTimer timer={timer} onChange={onTimer} />
  </View>;
}
function Small({ title, label, onPress }: { title: string; label: string; onPress: () => void }) {
  const colors = useTheme();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={[s.small, { borderColor: colors.line, backgroundColor: colors.soft }]}>
    <Text style={{ color: colors.primary, fontSize: 18, fontWeight: '700' }}>{title}</Text>
  </Pressable>;
}
const s = StyleSheet.create({
  section: { gap: 14 }, title: { fontSize: 20, fontWeight: '800' }, board: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1.5, borderRadius: 16, padding: 10, minHeight: 64 },
  doneText: { fontSize: 18, fontWeight: '700' }, itemText: { flex: 1, fontSize: 18, fontWeight: '700' }, small: { width: 48, height: 48, borderRadius: 24, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  blocks: { flexDirection: 'row', gap: 6 }, block: { flex: 1, height: 44, borderRadius: 8, borderWidth: 2 }, timerText: { fontSize: 20, fontWeight: '700', textAlign: 'center' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, grow: { flexGrow: 1 },
});
