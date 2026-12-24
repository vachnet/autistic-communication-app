import React, { useEffect, useRef, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { expo } from '../app.json';
import { CARD_SIZES, PALETTES, TEXT_SIZES, type CardSize, type PaletteId, type TextSize } from './design';
import { CARDS_PER_PAGE, SPEECH_RATES, defaultPreferences, type Look, type Preferences as PreferenceValues } from './storageCore';
import { backupCards, restoreCards } from './backup';
import { SEED_WORDS, type Word } from './domain';
import Guide from './Guide';
import { useTheme } from './theme';
import { Text } from './text';
import { Action, Notice, WordCard, focusHeading, focusable } from './ui';

/** The whole row is the target. The web uses a pressed button because Space does not work on role="switch" there. */
function Toggle({ label, on, onPress, disabled }: { label: string; on: boolean; onPress: () => void; disabled: boolean }) {
  const colors = useTheme();
  const web = Platform.OS === 'web';
  return <Pressable accessibilityRole={web ? 'button' : 'switch'} accessibilityLabel={label} accessibilityState={{ checked: on, disabled }}
    aria-pressed={web ? on : undefined} disabled={disabled} onPress={onPress} style={[s.setting, { borderColor: colors.line }]}>
    <Text style={[s.settingLabel, { color: colors.ink }]}>{label}</Text>
    <View style={[s.track, { borderColor: on ? colors.primary : colors.line, backgroundColor: on ? colors.primary : colors.surface, alignItems: on ? 'flex-end' : 'flex-start' }]}>
      <View style={[s.thumb, { backgroundColor: on ? colors.onPrimary : colors.line }]} />
    </View>
  </Pressable>;
}
function Choices<T>({ title, options, value, onPick, disabled }: {
  title: string; options: readonly (readonly [string, T])[]; value: T; onPick: (next: T) => void; disabled: boolean;
}) {
  const colors = useTheme();
  return <View role="group" aria-label={title}>
    <Text accessibilityRole="header" aria-level={3} style={[s.sub, { color: colors.ink }]}>{title}</Text>
    <View style={s.row}>{options.map(([name, option]) => <View key={name} style={s.choice}>
      <Action title={`${value === option ? '✓ ' : ''}${name}`} selected={value === option} secondary={value !== option}
        disabled={disabled} onPress={() => onPick(option)} />
    </View>)}</View>
  </View>;
}
function Backup({ words, onRestore, disabled, setBusy }: {
  words: Word[]; onRestore: (words: Word[]) => Promise<void>; disabled: boolean; setBusy: (busy: boolean) => void;
}) {
  const colors = useTheme();
  const [message, setMessage] = useState('');
  const perform = async (task: () => Promise<string | undefined>, failed: string) => {
    setBusy(true); setMessage('กำลังทำงาน กรุณารอสักครู่');
    try { setMessage(await task() ?? ''); } catch { setMessage(failed); } finally { setBusy(false); }
  };
  return <View role="group" aria-label="สำรองบัตรคำของครอบครัว">
    <Text accessibilityRole="header" aria-level={2} style={[s.sub, { color: colors.ink }]}>สำรองบัตรคำของครอบครัว</Text>
    <Text style={[s.body, { color: colors.muted }]}>ไฟล์สำรองมีรูปและเสียงของครอบครัว ควรเก็บไว้ในที่ส่วนตัว นอกเครื่องนี้</Text>
    {/* Above the buttons: below them it can be off screen. */}
    {!!message && <Notice>{message}</Notice>}
    <Action testID="backup-cards" title={`สำรองบัตรคำ (${words.length} ใบ)`} secondary disabled={disabled || !words.length} onPress={() => void perform(async () => {
      const saved = await backupCards(words);
      if (saved === undefined) return undefined;
      return saved === words.length ? `สำรองแล้ว ${saved} ใบ` : `สำรองได้ ${saved} จาก ${words.length} ใบ เพราะไม่พบรูปหรือเสียงของบัตรที่เหลือ`;
    }, 'สำรองไม่สำเร็จ ลองเลือกโฟลเดอร์อื่น หรือตรวจสอบพื้นที่ว่าง')} />
    <Action testID="restore-cards" title="กู้คืนจากไฟล์สำรอง" secondary disabled={disabled} onPress={() => void perform(async () => {
      const added = await restoreCards(words.map(w => w.id), onRestore);
      if (added === undefined) return undefined;
      return added ? `เพิ่มบัตรคำแล้ว ${added} ใบ` : 'บัตรคำในไฟล์นี้มีอยู่ในเครื่องแล้ว';
    }, 'กู้คืนไม่สำเร็จ ไฟล์อาจไม่สมบูรณ์หรือไม่ใช่ไฟล์สำรองของแอปนี้ บัตรคำเดิมยังอยู่ครบ')} />
  </View>;
}
/** One block of related settings, like the grouped lists phones use. */
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const colors = useTheme();
  return <View role="group" aria-label={title} style={[s.section, { borderColor: colors.line, backgroundColor: colors.surface }]}>
    <Text accessibilityRole="header" aria-level={2} style={[s.title, { color: colors.ink }]}>{title}</Text>
    {children}
  </View>;
}
function Themes({ value, onPick, disabled }: { value: PaletteId; onPick: (next: PaletteId) => void; disabled: boolean }) {
  const colors = useTheme();
  return <View role="group" aria-label="สีของแอป">
    <Text accessibilityRole="header" aria-level={3} style={[s.sub, { color: colors.ink }]}>สีของแอป</Text>
    <View style={s.row}>{(Object.keys(PALETTES) as PaletteId[]).map(id => {
      const { name, paper, primary, selected, line } = PALETTES[id];
      return <Pressable key={id} testID={`theme-${id}`} accessibilityRole="button" accessibilityState={{ selected: id === value, disabled }} aria-pressed={id === value} disabled={disabled} onPress={() => onPick(id)}
        style={[s.theme, { borderColor: id === value ? colors.primary : colors.line, borderWidth: id === value ? 3 : 1.5, backgroundColor: colors.paper }]}>
        <View aria-hidden style={s.swatch}>{[paper, selected, primary].map(color => <View key={color} style={[s.dot, { backgroundColor: color, borderColor: line }]} />)}</View>
        <Text style={[s.themeName, { color: colors.ink }]}>{id === value ? '✓ ' : ''}{name}</Text>
      </Pressable>;
    })}</View>
  </View>;
}
const EXAMPLE = ['i', 'eat', 'rice'].map(id => SEED_WORDS.find(w => w.id === id)!);
/** Tabs the adult can take away. Talking always stays. */
const OPTIONAL_TABS = [['today', 'วันนี้'], ['practice', 'ฝึก'], ['activities', 'กิจกรรม'], ['calm', 'พัก']] as const;
export default function Preferences({ value, adult, onMode, words, hidden, onHidden, onChange, onRestore, onTry, onClose, disabled: locked }: {
  value: PreferenceValues; adult: boolean; onMode: (adult: boolean) => void; words: Word[]; hidden: string[]; onHidden: (next: string[]) => void;
  onRestore: (words: Word[]) => Promise<void>; onChange: (next: PreferenceValues) => void; onTry: (words: Word[]) => void; onClose: () => void; disabled: boolean;
}) {
  const colors = useTheme();
  const [guide, setGuide] = useState(false);
  const [askReset, setAskReset] = useState(false);
  const [busy, setBusy] = useState(false);
  const disabled = locked || busy; // A setting saved during a restore could overwrite the new cards.
  const heading = useRef<React.ComponentRef<typeof Text>>(null);
  const pageSeen = useRef(false);
  useEffect(() => {
    if (guide) pageSeen.current = true;
    else if (pageSeen.current) focusHeading(heading.current);
  }, [guide]);
  const set = (patch: Partial<PreferenceValues>) => onChange({ ...value, ...patch });
  const note = (text: string) => <Text style={[s.body, { color: colors.muted }]}>{text}</Text>;
  const onOff = (key: 'autoSpeak' | 'sortByUse' | 'showLabels' | 'motion', label: string) =>
    <Toggle label={label} on={value[key]} disabled={disabled} onPress={() => set({ [key]: !value[key] })} />;
  return <Modal aria-label={guide ? 'คู่มือผู้ปกครอง' : 'ตั้งค่า'} animationType="none" onRequestClose={() => { if (guide) setGuide(false); else if (!busy) onClose(); }}>
    {/* On iOS a Modal is its own window: without its own provider it gets no insets and slides under the status bar. */}
    <SafeAreaProvider><SafeAreaView style={{ flex: 1, backgroundColor: colors.paper }}>
      {guide ? <ScrollView key="guide" contentContainerStyle={s.content}><Guide onBack={() => setGuide(false)} /></ScrollView> : <ScrollView contentContainerStyle={s.content}>
        <Text ref={heading} {...focusable} accessibilityRole="header" aria-level={1} style={[s.heading, { color: colors.ink }]}>ตั้งค่า</Text>
        <Action testID="close-settings" title="✓ เสร็จแล้ว" disabled={busy} onPress={onClose} />
        <Section title="โหมด">
          <View style={s.row}>{([['mode-child', 'เด็ก', false], ['mode-adult', 'ผู้ใหญ่', true]] as const).map(([id, name, mode]) => <View key={id} style={s.choice}>
            <Action testID={id} title={`${adult === mode ? '✓ ' : ''}${name}`} selected={adult === mode} secondary={adult !== mode} disabled={busy} onPress={() => onMode(mode)} />
          </View>)}</View>
          {note('โหมดผู้ใหญ่เปลี่ยนทุกแท็บเป็นหน้าสำหรับจัดบัตรคำ ตาราง แบบฝึก กิจกรรม และหน้าพัก เปิดแอปใหม่จะเป็นโหมดเด็กเสมอ')}
        </Section>
        <Section title="หน้าจอ">
          <View style={s.preview}><WordCard word={EXAMPLE[0]} note="♫ ฟัง" width={150} onPress={() => onTry([EXAMPLE[0]])} /></View>
          <Themes value={value.palette} disabled={disabled} onPick={palette => set({ palette })} />
          <Choices title="ขนาดตัวอักษร" value={value.textSize} disabled={disabled} onPick={textSize => set({ textSize })}
            options={(Object.keys(TEXT_SIZES) as TextSize[]).map(id => [TEXT_SIZES[id].name, id] as const)} />
          <Choices<Look> title="รูปทรง" value={value.look} disabled={disabled} onPick={look => set({ look })}
            options={[['เรียบ (ไม่มีเงา)', 'calm'], ['นุ่มนวล (มีเงา)', 'soft']]} />
          {onOff('motion', 'ให้รูปค่อย ๆ ปรากฏ')}
          {note('เมื่อปิด รูปจะขึ้นทันที แอปจะปิดให้เองถ้าเครื่องตั้งค่าลดการเคลื่อนไหวไว้')}
        </Section>
        <Section title="บัตรคำ">
          <Choices title="ขนาดบัตรคำ" value={value.cardSize} disabled={disabled} onPick={cardSize => set({ cardSize })}
            options={(Object.keys(CARD_SIZES) as CardSize[]).map(id => [CARD_SIZES[id].name, id] as const)} />
          {note('บนโทรศัพท์ ขนาดปกติแสดง 2 ใบต่อแถว เมื่อเปลี่ยนขนาด ตำแหน่งบัตรจะเปลี่ยนด้วย')}
          <Choices title="จำนวนบัตรคำต่อหน้า" value={value.cardsPerPage} disabled={disabled} onPick={cardsPerPage => set({ cardsPerPage })}
            options={CARDS_PER_PAGE.map(n => [n ? `${n} ใบ` : 'ทั้งหมด', n] as const)} />
          {onOff('showLabels', 'แสดงคำใต้รูป')}
          {onOff('sortByUse', 'เรียงบัตรคำตามที่ใช้บ่อย')}
          {note('เมื่อปิด บัตรคำอยู่ที่เดิมทุกครั้ง ช่วยให้จำตำแหน่งได้')}
        </Section>
        <Section title="เสียง">
          <Choices title="ระดับเสียง" value={value.volume} disabled={disabled} onPick={volume => set({ volume })}
            options={[['เบา', 0.4], ['กลาง', 0.7], ['ดัง', 1]]} />
          <Choices title="ความเร็วเสียงพูด" value={value.speechRate} disabled={disabled} onPick={speechRate => set({ speechRate })}
            options={[['ปกติ', SPEECH_RATES.normal], ['ช้า', SPEECH_RATES.slow]]} />
          {note('บัตรคำที่บันทึกเสียงเองเล่นด้วยความเร็วเดิม')}
          <Action testID="try-voice" title="♫ ลองฟังเสียง" secondary disabled={busy} onPress={() => onTry(EXAMPLE)} />
          {onOff('autoSpeak', 'พูดประโยคอัตโนมัติเมื่อเลือกเสร็จ')}
          {note('เมื่อปิด คุณกดปุ่มพูดเองได้ทุกครั้ง')}
        </Section>
        <Section title="แท็บที่เด็กเห็น">
          {OPTIONAL_TABS.map(([id, name]) => { const tab = `tab-${id}`; const on = !hidden.includes(tab);
            return <Toggle key={id} label={name} on={on} disabled={disabled} onPress={() => onHidden(on ? [...hidden, tab] : hidden.filter(h => h !== tab))} />; })}
          {note('แท็บ “พูด” เปิดอยู่เสมอ')}
        </Section>
        {/* The web demo does not keep added cards, so there is nothing to back up. */}
        {Platform.OS !== 'web' && <View style={[s.section, { borderColor: colors.line, backgroundColor: colors.surface }]}><Backup words={words} onRestore={onRestore} disabled={disabled} setBusy={setBusy} /></View>}
        <Section title="ช่วยเหลือและเกี่ยวกับแอป">
          <Action testID="open-guide" title="คู่มือผู้ปกครอง: ใช้บัตรคำอย่างไร" secondary disabled={busy} onPress={() => setGuide(true)} />
          {askReset ? <>
            {note('คืนค่าสี ตัวอักษร บัตรคำ และเสียงเป็นค่าเริ่มต้น? บัตรคำ ตาราง และดาวไม่หายไป')}
            <Action testID="reset-yes" title="คืนค่าเริ่มต้น" disabled={disabled} onPress={() => { setAskReset(false); onChange(defaultPreferences()); }} />
            <Action title="ไม่คืนค่า" secondary onPress={() => setAskReset(false)} />
          </> : <Action testID="reset" title="คืนค่าตั้งค่าเริ่มต้น" secondary disabled={disabled} onPress={() => setAskReset(true)} />}
          {note(`สื่อสารด้วยกัน รุ่น ${expo.version} · ไม่มีโฆษณา ไม่ต้องมีบัญชี และไม่ส่งข้อมูลออกจากเครื่องนี้เอง`)}
          {note('รูปภาพ: Twemoji (CC-BY 4.0) และ Mulberry Symbols (CC BY-SA 4.0) · เสียงในแอปเป็นเสียง AI จาก VoxCPM2 ไม่ใช่เสียงคนจริง')}
        </Section>
      </ScrollView>}
    </SafeAreaView></SafeAreaProvider>
  </Modal>;
}
const s = StyleSheet.create({
  content: { padding: 20, width: '100%', maxWidth: 600, alignSelf: 'center', gap: 14 },
  heading: { fontSize: 30, fontWeight: '800' }, title: { fontSize: 22, fontWeight: '800' }, sub: { fontSize: 18, fontWeight: '700', marginBottom: 6 }, body: { fontSize: 16 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, choice: { flexGrow: 1 },
  setting: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 14, borderTopWidth: 1, minHeight: 64 },
  settingLabel: { flex: 1, fontSize: 19 },
  track: { width: 56, height: 32, borderRadius: 16, borderWidth: 2, padding: 3, justifyContent: 'center' },
  section: { borderWidth: 1.5, borderRadius: 20, padding: 16, gap: 14 }, preview: { alignItems: 'center' },
  theme: { flexGrow: 1, minWidth: 96, borderRadius: 16, padding: 10, gap: 8, alignItems: 'center' }, swatch: { flexDirection: 'row' }, dot: { width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, marginHorizontal: -3 }, themeName: { fontSize: 16, fontWeight: '700' },
  thumb: { width: 22, height: 22, borderRadius: 11 },
});
