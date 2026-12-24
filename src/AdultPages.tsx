import React, { useState } from 'react';
import { Platform, Share, StyleSheet, Text, View } from 'react-native';
import { wordReport } from './activityCore';
import { SEED_WORDS, STAGES, STAGE_LABELS, type Usage, type Word } from './domain';
import { useTheme } from './theme';
import { Action, Body, Cards, Notice, Picture, ScreenHeading, WordCard, wordName } from './ui';

export function ManageCards({ words, hidden, onHidden, onDelete, disabled, onBack }: {
  words: Word[]; hidden: string[]; onHidden: (next: string[]) => void; onDelete: (word: Word) => Promise<void>; disabled: boolean; onBack: () => void;
}) {
  const colors = useTheme();
  const [asked, setAsked] = useState<string>();
  const [message, setMessage] = useState('');
  return <View style={s.section}>
    <ScreenHeading level={1}>จัดการบัตรคำ</ScreenHeading>
    <Body>แตะบัตรเพื่อซ่อนหรือแสดง บัตรที่ซ่อนไม่ถูกลบ เริ่มจากคำน้อย ๆ แล้วค่อยเพิ่มได้</Body>
    {!!message && <Notice>{message}</Notice>}
    {words.length > 0 && <View style={s.section}>
      <Text accessibilityRole="header" aria-level={2} style={[s.title, { color: colors.ink }]}>ลบบัตรของครอบครัว</Text>
      {words.map((word, i) => <View key={word.id} style={[s.row, { borderColor: colors.line }]}>
        <Picture word={word} size={56} />
        <View style={s.grow}>{asked === word.id ? <>
          <Text style={[s.count, { color: colors.ink }]}>ลบรูปและเสียงของบัตรนี้ถาวร?</Text>
          <Action testID={`delete-yes-${word.id}`} title="ลบถาวร" disabled={disabled} onPress={() => { setAsked(undefined); void onDelete(word).then(() => setMessage('ลบบัตรแล้ว'), () => setMessage('ลบไม่สำเร็จ บัตรยังอยู่')); }} />
          <Action title="ไม่ลบ" secondary onPress={() => setAsked(undefined)} />
        </> : <Action testID={`delete-${word.id}`} title={`ลบ ${word.label || `บัตรใบที่ ${i + 1}`}`} secondary disabled={disabled} onPress={() => { setMessage(''); setAsked(word.id); }} />}</View>
      </View>)}
    </View>}
    {STAGES.map(stage => <View key={stage} style={s.section}>
      <Text accessibilityRole="header" aria-level={2} style={[s.title, { color: colors.ink }]}>{STAGE_LABELS[stage]}</Text>
      <Cards>{[...SEED_WORDS, ...words].filter(w => w.stage === stage).map((word, i) => {
        const off = hidden.includes(word.id);
        return <WordCard key={word.id} word={word} armed={!off} note={off ? '✕ ซ่อนอยู่' : '✓ แสดง'} width={150} position={i + 1}
          onPress={() => { if (!disabled) onHidden(off ? hidden.filter(id => id !== word.id) : [...hidden, word.id]); }} />;
      })}</Cards>
    </View>)}
    <Action testID="close-page" title="กลับไปหน้าปรับแต่ง" onPress={onBack} />
  </View>;
}

export function WordReport({ words, usage, onBack }: { words: Word[]; usage: Usage; onBack: () => void }) {
  const colors = useTheme();
  const all = [...SEED_WORDS, ...words];
  const used = wordReport(all, usage);
  const summary = `ใช้แล้ว ${used.length} จาก ${all.length} คำ`;
  const share = () => void Share.share({ message: [`คำที่ใช้ในแอปสื่อสารด้วยกัน: ${summary}`, ...used.map(({ word, count }) => `${wordName(word)} ${count} ครั้ง`)].join('\n') }).catch(() => {});
  return <View style={s.section}>
    <ScreenHeading level={1}>คำที่เด็กใช้</ScreenHeading>
    <Body>ใช้ดูว่าเด็กชอบคำไหน และควรชวนใช้คำไหนเพิ่ม ไม่ใช่คะแนน นับรวมตอนที่ผู้ใหญ่แตะให้ดูด้วย</Body>
    <Notice>{summary}</Notice>
    {STAGES.map(stage => {
      const rows = used.filter(({ word }) => word.stage === stage);
      return <View key={stage} style={s.section}>
        <Text accessibilityRole="header" aria-level={2} style={[s.title, { color: colors.ink }]}>{STAGE_LABELS[stage]}</Text>
        {!rows.length ? <Body>ยังไม่ได้ใช้</Body> : rows.map(({ word, count }) => <View key={word.id} style={[s.row, { borderColor: colors.line }]}>
          <Picture word={word} size={40} />
          <Text style={[s.count, s.grow, { color: colors.ink, fontWeight: '700' }]}>{wordName(word)}</Text>
          <Text style={[s.count, { color: colors.muted }]}>{count} ครั้ง</Text>
        </View>)}
      </View>;
    })}
    {/* Browsers on computers have no share sheet. */}
    {Platform.OS !== 'web' && <><Action testID="share-report" title="ส่งให้ครูหรือผู้ปกครอง" secondary disabled={!used.length} onPress={share} />
      <Body>คุณเลือกเองว่าจะส่งให้ใคร แอปไม่ส่งข้อมูลเอง</Body></>}
    <Action testID="close-page" title="กลับไปหน้าปรับแต่ง" onPress={onBack} />
  </View>;
}
const s = StyleSheet.create({
  section: { gap: 14 }, title: { fontSize: 20, fontWeight: '700', marginTop: 8 }, count: { fontSize: 18 }, grow: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, borderTopWidth: 1, paddingVertical: 8 },
});
