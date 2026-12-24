import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Steps } from './Activities';
import { ACTIVITIES, guideFor, nowAndNext } from './activityCore';
import { CARD_SIZES } from './design';
import type { Word } from './domain';
import { NOTE_LENGTH, type PlanItem } from './storageCore';
import { CardContext, useTheme } from './theme';
import { Action, Body, Cards, FadeIn, Notice, Picture, ScreenHeading, WordCard, wordName } from './ui';

export interface RunningTimer { endsAt: number; minutes: number }
const BLOCKS = 10;
/** Ten blocks that go out one at a time: how much time is left can be seen without reading or a moving clock. */
function VisualTimer({ timer, onChange, child = false }: { timer?: RunningTimer; onChange: (next?: RunningTimer) => void; child?: boolean }) {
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
    {!child && <Text accessibilityRole="header" aria-level={3} style={[s.title, { color: colors.ink }]}>จับเวลา</Text>}
    {timer ? <>
      <View accessible accessibilityRole="image" accessibilityLabel={text} style={s.blocks}>{Array.from({ length: BLOCKS }, (_, i) =>
        <View key={i} style={[s.block, { borderColor: colors.primary }, i < blocks && { backgroundColor: colors.primary }]} />)}</View>
      <Text testID="timer-text" style={[s.timerText, { color: colors.ink }]}>{text}</Text>
      {(!child || !left) && <Action testID="timer-stop" title={left ? 'เลิกจับเวลา' : 'ตกลง'} secondary onPress={() => onChange(undefined)} />}
    </> : <View style={s.row}>{[1, 3, 5, 10].map(minutes => <View key={minutes} style={s.grow}>
      <Action testID={`timer-${minutes}`} title={`${minutes} นาที`} secondary onPress={() => onChange({ minutes, endsAt: Date.now() + minutes * 60000 })} />
    </View>)}</View>}
  </View>;
}

const PLAN_MINUTES = [undefined, 5, 10, 15, 30];
type Item = PlanItem & { word: Word };
/** What an adult may add to one activity. The note keeps its own text while typing, so saving never moves the cursor. */
function Details({ item, onChange }: { item: Item; onChange: (patch: Partial<PlanItem>) => void }) {
  const colors = useTheme();
  const name = wordName(item.word);
  return <View role="group" aria-label={`รายละเอียด ${name}`} style={s.details}>
    <Text style={[s.label, { color: colors.ink }]}>บอกเด็กเพิ่ม (ไม่ใส่ก็ได้)</Text>
    <TextInput testID="plan-note" accessibilityLabel={`บอกเด็กเพิ่ม เรื่อง${name}`} defaultValue={item.note} maxLength={NOTE_LENGTH} multiline
      placeholder="เช่น ไปกับแม่ เอากระเป๋าไปด้วย" placeholderTextColor={colors.muted} onChangeText={text => onChange({ note: text.trim() || undefined })}
      style={[s.input, { color: colors.ink, borderColor: colors.line, backgroundColor: colors.paper }]} />
    <Text style={[s.label, { color: colors.ink }]}>ใช้เวลา</Text>
    <View style={s.row}>{PLAN_MINUTES.map(minutes => <View key={minutes ?? 0} style={s.grow}>
      <Action testID={`plan-minutes-${minutes ?? 0}`} title={`${item.minutes === minutes ? '✓ ' : ''}${minutes ? `${minutes} นาที` : 'ไม่จับเวลา'}`} selected={item.minutes === minutes}
        secondary={item.minutes !== minutes} onPress={() => onChange({ minutes })} />
    </View>)}</View>
    <Action testID="plan-toggle" title={item.done ? '↺ ยังไม่เสร็จ' : '✓ ทำแล้ว'} secondary onPress={() => onChange({ done: !item.done })} />
  </View>;
}

/** The child sees one thing to do now, its details, and what comes next. Everything that changes the plan is on the adult's side. */
export default function Today({ plan, words, onChange, speak, autoSpeak, cardWidth, timer, onTimer, toTop }: {
  plan: PlanItem[]; words: Word[]; onChange: (next: PlanItem[]) => void; speak: (words: Word[]) => void; autoSpeak: boolean; cardWidth: number;
  timer?: RunningTimer; onTimer: (next?: RunningTimer) => void; toTop: () => void;
}) {
  const colors = useTheme();
  const [adult, setAdult] = useState(false);
  const [asked, setAsked] = useState(false);
  const [opened, setOpened] = useState<number>();
  const [showSteps, setShowSteps] = useState(false);
  const choices = [...ACTIVITIES, ...words];
  // A family card can be missing (the web demo does not keep them): leave its item out instead of showing a hole.
  const items: Item[] = plan.flatMap(item => { const word = choices.find(w => w.id === item.id); return word ? [{ ...item, word }] : []; });
  const save = (next: Item[]) => onChange(next.map(({ word: _word, ...item }) => item));
  const change = (index: number, patch: Partial<PlanItem>) => save(items.map((item, i) => i === index ? { ...item, ...patch } : item));
  const rearrange = (next: Item[]) => { setOpened(undefined); save(next); };

  const [now, next] = nowAndNext(items).map(i => items[i]);
  const nowIndex = items.indexOf(now);
  // A new screen or a new activity starts at the top, or the child sees half a picture. Changes on the adult's side must not jump.
  useEffect(toTop, [adult, showSteps, adult || nowIndex]);

  if (adult) return <View style={s.section}>
    <ScreenHeading>จัดตาราง (ผู้ใหญ่)</ScreenHeading>
    <Body>แตะรูปด้านล่างเพื่อเพิ่ม เริ่มจาก 2–4 อย่างก็พอ</Body>
    {items.map((item, i) => { const { word, done, minutes, note } = item; return <View key={`${i}-${word.id}`} style={[s.item, { borderColor: colors.line, backgroundColor: done ? colors.soft : colors.surface }]}>
      <View style={s.itemRow}>
        <Pressable testID={`plan-${i}`} accessibilityRole="button" accessibilityState={{ expanded: opened === i }} aria-expanded={opened === i} onPress={() => setOpened(opened === i ? undefined : i)} style={s.itemMain}>
          <Picture word={word} size={44} />
          <View style={s.grow}>
            <Text style={[s.itemText, { color: colors.ink }]}>{i + 1}. {wordName(word)}{done ? ' ✓' : ''}</Text>
            <Text style={[s.itemNote, { color: colors.muted }]}>{[minutes && `${minutes} นาที`, note].filter(Boolean).join(' · ') || 'แตะเพื่อใส่รายละเอียด'}</Text>
          </View>
        </Pressable>
        {i > 0 && <Small label={`เลื่อน ${wordName(word)} ขึ้น`} title="▲" onPress={() => rearrange(items.map((other, j) => j === i - 1 ? item : j === i ? items[i - 1] : other))} />}
        <Small label={`เอา ${wordName(word)} ออก`} title="✕" onPress={() => rearrange(items.filter((_, j) => j !== i))} />
      </View>
      {opened === i && <Details item={item} onChange={patch => change(i, patch)} />}
    </View>; })}
    <Action testID="plan-done" title="✓ กลับไปหน้าของเด็ก" onPress={() => { setAdult(false); setAsked(false); }} />
    {items.some(item => item.done) && <Action testID="plan-restart" title="↺ เริ่มวันใหม่" secondary onPress={() => save(items.map(item => ({ ...item, done: false })))} />}
    <Cards>{choices.map((word, i) => <WordCard key={word.id} word={word} note="＋ เพิ่ม" width={cardWidth} position={i + 1} onPress={() => save([...items, { id: word.id, done: false, word }])} />)}</Cards>
    <VisualTimer timer={timer} onChange={onTimer} />
  </View>;

  const guide = now && guideFor(now.id);
  const finish = () => { change(nowIndex, { done: true }); if (timer) onTimer(undefined); };
  if (showSteps && guide) return <View style={s.child}>
    <Action testID="steps-back" title="กลับไปวันนี้" secondary onPress={() => setShowSteps(false)} />
    {/* Reading the story about the doctor is not the visit itself, so only step guides finish the activity. */}
    <Steps guide={guide} speak={speak} autoSpeak={autoSpeak} onDone={() => { setShowSteps(false); if (!guide.story) finish(); }} />
  </View>;
  const openAdult = () => { setOpened(undefined); setAdult(true); };
  return <View style={s.child}>
    <ScreenHeading>{now ? 'ตอนนี้' : 'วันนี้'}</ScreenHeading>
    {!items.length ? <Notice>ยังไม่มีตารางวันนี้ ผู้ใหญ่ช่วยจัดให้ได้</Notice> : !now ? <Notice>✓ ทำครบแล้ว</Notice> : <>
      <CardContext.Provider value={CARD_SIZES.large.card}><FadeIn key={`${nowIndex}-${now.id}`}>
        <WordCard word={now.word} armed note="♫ ฟัง" onPress={() => speak([now.word, ...now.note ? [{ id: 'plan-note', emoji: '', label: now.note, stage: 'object' as const }] : []])} />
      </FadeIn></CardContext.Provider>
      {!!now.note && <Text style={[s.note, { color: colors.ink }]}>{now.note}</Text>}
      {guide && <Pressable testID="plan-steps" accessibilityRole="button" onPress={() => setShowSteps(true)} style={[s.steps, { borderColor: colors.line, backgroundColor: colors.surface }]}>
        <Text style={[s.title, { color: colors.primary }]}>{guide.story ? 'ดูเรื่องนี้ก่อนไป' : `ดูทีละขั้น · ${guide.steps.length} ขั้น`}</Text>
        <View style={s.strip}>{guide.steps.map(step => <Picture key={step.id} word={step} size={36} />)}</View>
      </Pressable>}
      {timer ? <VisualTimer child timer={timer} onChange={onTimer} />
        : !!now.minutes && <Action testID="plan-timer" title={`เริ่มจับเวลา ${now.minutes} นาที`} secondary onPress={() => onTimer({ minutes: now.minutes!, endsAt: Date.now() + now.minutes! * 60000 })} />}
      <Action testID="plan-next" title="✓ ทำเสร็จแล้ว" onPress={finish} />
      {next && <Pressable testID="plan-upcoming" accessibilityRole="button" onPress={() => speak([next.word])} style={[s.itemMain, s.next]}>
        <Text style={[s.title, { color: colors.muted }]}>ต่อไป</Text>
        <Picture word={next.word} size={44} />
        <Text style={[s.itemText, s.grow, { color: colors.ink }]}>{wordName(next.word)} ♫</Text>
      </Pressable>}
    </>}
    {!now && timer && <VisualTimer child timer={timer} onChange={onTimer} />}
    {items.length > 2 && <View role="list" aria-label="ทั้งวัน" style={s.strip}>{items.map((item, i) => <View key={i} role="listitem" aria-label={`${wordName(item.word)}${item.done ? ' ทำแล้ว' : item === now ? ' ตอนนี้' : ''}`}
      style={[s.day, { borderColor: item === now ? colors.primary : 'transparent' }]}>
      <Picture word={item.word} size={32} />
      <Text style={[s.dayMark, { color: colors.primary }]}>{item.done ? '✓' : ' '}</Text>
    </View>)}</View>}
    <Pressable testID="plan-edit" accessibilityRole="button" accessibilityState={{ expanded: asked }} aria-expanded={asked} delayLongPress={800} onLongPress={openAdult} onPress={() => setAsked(!asked)}
      style={[s.adult, { borderColor: colors.line }]}><Text style={[s.itemNote, { color: colors.muted }]}>จัดตาราง · ผู้ใหญ่กดค้างเพื่อเปิด</Text></Pressable>
    {/* Holding is hard for some hands and impossible on a keyboard, so a tap offers a second button instead. */}
    {asked && <Action testID="plan-edit-open" title="เปิดหน้าจัดตาราง (สำหรับผู้ใหญ่)" secondary onPress={openAdult} />}
  </View>;
}
function Small({ title, label, onPress }: { title: string; label: string; onPress: () => void }) {
  const colors = useTheme();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={[s.small, { borderColor: colors.line, backgroundColor: colors.soft }]}>
    <Text style={{ color: colors.primary, fontSize: 18, fontWeight: '700' }}>{title}</Text>
  </Pressable>;
}
const s = StyleSheet.create({
  section: { gap: 14 }, child: { gap: 14, width: '100%', maxWidth: 600, alignSelf: 'center' }, title: { fontSize: 20, fontWeight: '800' },
  item: { borderWidth: 1.5, borderRadius: 16, padding: 10, gap: 12 }, itemRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  itemMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 }, itemText: { fontSize: 18, fontWeight: '700' }, itemNote: { fontSize: 15 },
  details: { gap: 8 }, label: { fontSize: 16, fontWeight: '700' }, input: { borderWidth: 1.5, borderRadius: 12, padding: 12, fontSize: 18, minHeight: 72, textAlignVertical: 'top' },
  note: { fontSize: 22, lineHeight: 36, fontWeight: '700', textAlign: 'center' },
  steps: { borderWidth: 1.5, borderRadius: 16, padding: 14, gap: 10 }, strip: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  next: { flex: 0, paddingHorizontal: 14, minHeight: 60 }, day: { alignItems: 'center', borderWidth: 2, borderRadius: 12, padding: 5 }, dayMark: { fontSize: 15, lineHeight: 20, fontWeight: '800' },
  adult: { minHeight: 48, justifyContent: 'center', alignItems: 'center', borderTopWidth: 1, marginTop: 14, paddingTop: 10 },
  small: { width: 48, height: 48, borderRadius: 24, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  blocks: { flexDirection: 'row', gap: 6 }, block: { flex: 1, height: 44, borderRadius: 8, borderWidth: 2 }, timerText: { fontSize: 20, fontWeight: '700', textAlign: 'center' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, grow: { flexGrow: 1, flexShrink: 1 },
});
