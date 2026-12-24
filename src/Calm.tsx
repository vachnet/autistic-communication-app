import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { CALM } from './activityCore';
import type { Word } from './domain';
import { useTheme } from './theme';
import { Text } from './text';
import { Action, Body, Cards, ScreenHeading, ShowHide, WordCard } from './ui';

const BREATH = 4; // seconds in, and seconds out
/** Four circles fill one by one, then empty one by one. Nothing grows or moves, and it makes no sound. */
function Breathing() {
  const colors = useTheme();
  const [second, setSecond] = useState<number>();
  const on = second !== undefined;
  useEffect(() => {
    if (!on) return;
    const tick = setInterval(() => setSecond(value => ((value ?? 0) + 1) % (BREATH * 2)), 1000);
    return () => clearInterval(tick);
  }, [on]);
  const filled = !on ? 0 : second < BREATH ? second + 1 : BREATH * 2 - second - 1;
  return <View role="group" aria-label="หายใจช้า ๆ" style={s.section}>
    <Text accessibilityRole="header" aria-level={3} style={[s.title, { color: colors.ink }]}>หายใจช้า ๆ</Text>
    <View aria-hidden style={s.circles}>{Array.from({ length: BREATH }, (_, i) =>
      <View key={i} style={[s.circle, { borderColor: colors.primary }, i < filled && { backgroundColor: colors.primary }]} />)}</View>
    <Text testID="breath-text" style={[s.breath, { color: colors.ink }]}>{!on ? 'วงกลมเติม หายใจเข้า · วงกลมหาย หายใจออก' : second < BREATH ? 'หายใจเข้า' : 'หายใจออก'}</Text>
    <Action testID="breathe" title={on ? 'หยุด' : 'เริ่ม'} secondary onPress={() => setSecond(on ? undefined : 0)} />
  </View>;
}
export default function Calm({ adult, hidden, onHidden, speak, cardWidth }: { adult: boolean; hidden: string[]; onHidden: (next: string[]) => void; speak: (words: Word[]) => void; cardWidth: number }) {
  if (adult) return <View style={s.section}>
    <ScreenHeading>จัดหน้าพัก</ScreenHeading>
    <Body>เลือกสิ่งที่ทำให้เด็กได้จริงเมื่อขอ</Body>
    <ShowHide cards={CALM} hidden={hidden} onHidden={onHidden} width={cardWidth} />
  </View>;
  return <View style={s.section}>
    <ScreenHeading>พักก่อนได้</ScreenHeading>
    <Body>ไม่ต้องพูดก็ได้ อยู่หน้านี้นานเท่าที่ต้องการ</Body>
    <Cards>{CALM.filter(word => !hidden.includes(word.id)).map(word => <WordCard key={word.id} word={word} note="♫ แตะเพื่อพูด" width={cardWidth} onPress={() => speak([word])} />)}</Cards>
    <Breathing />
  </View>;
}
const s = StyleSheet.create({
  section: { gap: 14 }, title: { fontSize: 20, fontWeight: '800', marginTop: 8 }, circles: { flexDirection: 'row', justifyContent: 'center', gap: 14 },
  circle: { width: 52, height: 52, borderRadius: 26, borderWidth: 3 }, breath: { fontSize: 20, fontWeight: '700', textAlign: 'center' },
});
