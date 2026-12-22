import React from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PALETTES, type PaletteId } from './design';
import type { Look, Preferences as PreferenceValues } from './storageCore';
import { useTheme } from './theme';
import { Action } from './ui';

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
export default function Preferences({ value, onChange, onClose, disabled }: {
  value: PreferenceValues; onChange: (next: PreferenceValues) => void; onClose: () => void; disabled: boolean;
}) {
  const colors = useTheme();
  return <Modal aria-label="ปรับให้สบายตา" animationType="none" onRequestClose={onClose}>
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.paper }}>
      <ScrollView contentContainerStyle={s.content}>
        <Text accessibilityRole="header" aria-level={1} style={[s.heading, { color: colors.ink }]}>ปรับให้สบายตา</Text>
        <Choices title="สี" value={value.palette} disabled={disabled} onPick={palette => onChange({ ...value, palette })}
          options={(Object.keys(PALETTES) as PaletteId[]).map(id => [PALETTES[id].name, id] as const)} />
        <Choices title="ระดับเสียง" value={value.volume} disabled={disabled} onPick={volume => onChange({ ...value, volume })}
          options={[['เบา', 0.4], ['กลาง', 0.7], ['ดัง', 1]]} />
        <Choices<Look> title="หน้าตาของแอป" value={value.look} disabled={disabled} onPick={look => onChange({ ...value, look })}
          options={[['เรียบ (ไม่มีเงา)', 'calm'], ['นุ่มนวล (มีเงา)', 'soft']]} />
        <Toggle label="พูดประโยคอัตโนมัติเมื่อเลือกเสร็จ" on={value.autoSpeak} disabled={disabled}
          onPress={() => onChange({ ...value, autoSpeak: !value.autoSpeak })} />
        <Text style={[s.body, { color: colors.muted }]}>เมื่อปิด คุณกดปุ่มพูดเองได้ทุกครั้ง</Text>
        <Toggle label="เรียงบัตรคำตามที่ใช้บ่อย" on={value.sortByUse} disabled={disabled}
          onPress={() => onChange({ ...value, sortByUse: !value.sortByUse })} />
        <Text style={[s.body, { color: colors.muted }]}>เมื่อปิด บัตรคำอยู่ที่เดิมทุกครั้ง ช่วยให้จำตำแหน่งได้</Text>
        <Action title="กลับไปเลือกคำ" onPress={onClose} />
      </ScrollView>
    </SafeAreaView>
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
