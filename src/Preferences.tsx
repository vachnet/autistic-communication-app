import React, { useEffect, useRef, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { CARD_SIZES, PALETTES, type CardSize, type PaletteId } from './design';
import { CARDS_PER_PAGE, SPEECH_RATES, type Look, type Preferences as PreferenceValues } from './storageCore';
import { backupCards, restoreCards } from './backup';
import type { Usage, Word } from './domain';
import { ManageCards, WordReport } from './AdultPages';
import Guide from './Guide';
import { useTheme } from './theme';
import { Action, Notice, focusHeading, focusable } from './ui';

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
    <Text accessibilityRole="header" aria-level={2} style={[s.sub, { color: colors.ink }]}>{title}</Text>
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
const PAGES = { guide: 'คู่มือผู้ปกครอง', cards: 'จัดการบัตรคำ', report: 'คำที่เด็กใช้' };
export default function Preferences({ value, words, usage, hidden, onHidden, onDelete, onChange, onRestore, onClose, disabled: locked }: {
  value: PreferenceValues; words: Word[]; usage: Usage; hidden: string[]; onHidden: (next: string[]) => void; onDelete: (word: Word) => Promise<void>; onRestore: (words: Word[]) => Promise<void>; onChange: (next: PreferenceValues) => void; onClose: () => void; disabled: boolean;
}) {
  const colors = useTheme();
  const [page, setPage] = useState<keyof typeof PAGES>();
  const [busy, setBusy] = useState(false);
  const disabled = locked || busy; // A setting saved during a restore could overwrite the new cards.
  const heading = useRef<React.ComponentRef<typeof Text>>(null);
  const pageSeen = useRef(false);
  useEffect(() => {
    if (page) pageSeen.current = true;
    else if (pageSeen.current) focusHeading(heading.current);
  }, [page]);
  const back = () => setPage(undefined);
  return <Modal aria-label={page ? PAGES[page] : 'ปรับให้สบายตา'} animationType="none" onRequestClose={() => { if (page) back(); else if (!busy) onClose(); }}>
    {/* On iOS a Modal is its own window: without its own provider it gets no insets and slides under the status bar. */}
    <SafeAreaProvider><SafeAreaView style={{ flex: 1, backgroundColor: colors.paper }}>
      {page ? <ScrollView key={page} contentContainerStyle={s.content}>
        {page === 'guide' ? <Guide onBack={back} />
          : page === 'report' ? <WordReport words={words} usage={usage} onBack={back} />
          : <ManageCards words={words} hidden={hidden} onHidden={onHidden} onDelete={onDelete} disabled={disabled} onBack={back} />}
      </ScrollView> : <ScrollView contentContainerStyle={s.content}>
        <Text ref={heading} {...focusable} accessibilityRole="header" aria-level={1} style={[s.heading, { color: colors.ink }]}>ปรับให้สบายตา</Text>
        <Choices title="สี" value={value.palette} disabled={disabled} onPick={palette => onChange({ ...value, palette })}
          options={(Object.keys(PALETTES) as PaletteId[]).map(id => [PALETTES[id].name, id] as const)} />
        <Choices title="ระดับเสียง" value={value.volume} disabled={disabled} onPick={volume => onChange({ ...value, volume })}
          options={[['เบา', 0.4], ['กลาง', 0.7], ['ดัง', 1]]} />
        <Choices title="ความเร็วเสียงพูด" value={value.speechRate} disabled={disabled} onPick={speechRate => onChange({ ...value, speechRate })}
          options={[['ปกติ', SPEECH_RATES.normal], ['ช้า', SPEECH_RATES.slow]]} />
        <Text style={[s.body, { color: colors.muted }]}>บัตรคำที่บันทึกเสียงเองเล่นด้วยความเร็วเดิม</Text>
        <Choices title="ขนาดบัตรคำ" value={value.cardSize} disabled={disabled} onPick={cardSize => onChange({ ...value, cardSize })}
          options={(Object.keys(CARD_SIZES) as CardSize[]).map(id => [CARD_SIZES[id].name, id] as const)} />
        <Text style={[s.body, { color: colors.muted }]}>บนโทรศัพท์ ขนาดปกติแสดง 2 ใบต่อแถว เมื่อเปลี่ยนขนาด ตำแหน่งบัตรจะเปลี่ยนด้วย</Text>
        <Choices title="จำนวนบัตรคำต่อหน้า" value={value.cardsPerPage} disabled={disabled} onPick={cardsPerPage => onChange({ ...value, cardsPerPage })}
          options={CARDS_PER_PAGE.map(n => [n ? `${n} ใบ` : 'ทั้งหมด', n] as const)} />
        <Choices<Look> title="หน้าตาของแอป" value={value.look} disabled={disabled} onPick={look => onChange({ ...value, look })}
          options={[['เรียบ (ไม่มีเงา)', 'calm'], ['นุ่มนวล (มีเงา)', 'soft']]} />
        <Toggle label="พูดประโยคอัตโนมัติเมื่อเลือกเสร็จ" on={value.autoSpeak} disabled={disabled}
          onPress={() => onChange({ ...value, autoSpeak: !value.autoSpeak })} />
        <Text style={[s.body, { color: colors.muted }]}>เมื่อปิด คุณกดปุ่มพูดเองได้ทุกครั้ง</Text>
        <Toggle label="เรียงบัตรคำตามที่ใช้บ่อย" on={value.sortByUse} disabled={disabled}
          onPress={() => onChange({ ...value, sortByUse: !value.sortByUse })} />
        <Text style={[s.body, { color: colors.muted }]}>เมื่อปิด บัตรคำอยู่ที่เดิมทุกครั้ง ช่วยให้จำตำแหน่งได้</Text>
        <Toggle label="ให้รูปค่อย ๆ ปรากฏ" on={value.motion} disabled={disabled}
          onPress={() => onChange({ ...value, motion: !value.motion })} />
        <Text style={[s.body, { color: colors.muted }]}>เมื่อปิด รูปจะขึ้นทันที แอปจะปิดให้เองถ้าเครื่องตั้งค่าลดการเคลื่อนไหวไว้</Text>
        <Action testID="open-guide" title="คู่มือผู้ปกครอง: ใช้บัตรคำอย่างไร" secondary disabled={busy} onPress={() => setPage('guide')} />
        <Action testID="open-cards" title="จัดการบัตรคำ: ซ่อนหรือลบ" secondary disabled={busy} onPress={() => setPage('cards')} />
        <Action testID="open-report" title="คำที่เด็กใช้" secondary disabled={busy} onPress={() => setPage('report')} />
        {/* The web demo does not keep added cards, so there is nothing to back up. */}
        {Platform.OS !== 'web' && <Backup words={words} onRestore={onRestore} disabled={disabled} setBusy={setBusy} />}
        <Action title="กลับไปเลือกคำ" disabled={busy} onPress={onClose} />
      </ScrollView>}
    </SafeAreaView></SafeAreaProvider>
  </Modal>;
}
const s = StyleSheet.create({
  content: { padding: 20, width: '100%', maxWidth: 600, alignSelf: 'center', gap: 14 },
  heading: { fontSize: 30, fontWeight: '800' }, sub: { fontSize: 20, fontWeight: '700', marginBottom: 6 }, body: { fontSize: 16 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, choice: { flexGrow: 1 },
  setting: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 14, borderTopWidth: 1, minHeight: 64 },
  settingLabel: { flex: 1, fontSize: 19 },
  track: { width: 56, height: 32, borderRadius: 16, borderWidth: 2, padding: 3, justifyContent: 'center' },
  thumb: { width: 22, height: 22, borderRadius: 11 },
});
