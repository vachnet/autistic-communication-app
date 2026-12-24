import React, { useEffect, useRef } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { EMOJI_IMAGES } from './emojiImages';
import { useTheme } from './theme';
import { Text } from './text';
import { Action, focusHeading, focusable } from './ui';

const TIPS = [
  ['แตะให้ดูก่อน', 'ระหว่างที่คุณพูด ให้แตะบัตรคำไปด้วย เช่น ตอนกินข้าว แตะ “ฉัน” “กิน” “ข้าว”'],
  ['รอ', 'ให้เวลาเด็กคิด ไม่ต้องเร่ง และไม่ต้องถามซ้ำ'],
  ['ไม่บังคับ', 'เด็กไม่ต้องแตะตามหรือพูดตาม แค่ดูและฟังก็ได้'],
  ['ตอบรับทุกแบบ', 'การชี้ ท่าทาง เสียง และบัตรคำ คือการสื่อสารทั้งหมด ตอบสิ่งที่เด็กอยากบอก'],
  ['ใช้ในเรื่องจริง', 'เริ่มจากไม่กี่คำในกิจวัตรที่ทำทุกวัน และในสิ่งที่เด็กชอบ'],
  ['ให้ใช้ได้เสมอ', 'อย่าเก็บแอปเพื่อลงโทษ หรือให้ใช้เป็นรางวัล ดาวในหน้า “ฝึก” ให้เพราะทำเสร็จ และไม่มีการหักดาว'],
  ['บอกล่วงหน้า', 'ใช้หน้า “วันนี้” ให้เห็นว่าตอนนี้ทำอะไร และต่อไปคืออะไร เปิดโหมดผู้ใหญ่ในหน้าตั้งค่า เพื่อเลือกกิจกรรม ใส่เวลา และบอกรายละเอียด ถ้าแผนเปลี่ยน ให้แก้ตารางให้เด็กเห็น'],
  ['ให้เลือกจริง', 'ในหน้า “กิจกรรม” ใส่เฉพาะตัวเลือกที่ให้ได้ และยอมรับเมื่อเด็กเลือก “ไม่เอาเลย”'],
  ['ฝึกแบบสบาย ๆ', 'หน้า “ฝึก” ให้เด็กฟังแล้วเรียงประโยค เลือกประโยคได้ในโหมดผู้ใหญ่ ให้เด็กหยุดได้ทุกเมื่อ แล้วชวนใช้ประโยคนั้นในเรื่องจริง ถ้าดาวทำให้เครียด ปิดได้'],
  ['พักได้เสมอ', 'หน้า “พัก” มีไว้ให้เด็กเลือกเอง ไม่ใช่การลงโทษ และไม่ต้องรอให้ทำงานเสร็จก่อน'],
] as const;

export default function Guide({ onBack }: { onBack: () => void }) {
  const colors = useTheme();
  const heading = useRef<React.ComponentRef<typeof Text>>(null);
  useEffect(() => focusHeading(heading.current), []);
  return <>
    <Text ref={heading} {...focusable} accessibilityRole="header" aria-level={1} style={[s.heading, { color: colors.ink }]}>ใช้บัตรคำกับเด็กอย่างไร</Text>
    <View accessible accessibilityRole="image" accessibilityLabel="ตัวอย่างประโยค ฉัน กิน ข้าว" style={[s.example, { backgroundColor: colors.soft }]}>
      {(['🙋', '🍽️', '🍚'] as const).map(emoji => <Image key={emoji} source={EMOJI_IMAGES[emoji]} style={s.picture} />)}
    </View>
    {TIPS.map(([title, text], i) => <View key={title} style={s.tip}>
      <Text accessibilityRole="header" aria-level={2} style={[s.title, { color: colors.ink }]}>{i + 1}. {title}</Text>
      <Text style={[s.body, { color: colors.muted }]}>{text}</Text>
    </View>)}
    <Text style={[s.body, { color: colors.muted }]}>แอปนี้ไม่ใช้แทนนักแก้ไขการพูด หากกังวลเรื่องการสื่อสารของเด็ก ควรปรึกษาผู้เชี่ยวชาญ</Text>
    <Action testID="close-guide" title="กลับไปตั้งค่า" onPress={onBack} />
  </>;
}
const s = StyleSheet.create({
  heading: { fontSize: 30, fontWeight: '800' }, title: { fontSize: 20, fontWeight: '700' }, body: { fontSize: 17, lineHeight: 28 },
  example: { flexDirection: 'row', justifyContent: 'center', gap: 20, padding: 16, borderRadius: 16 }, picture: { width: 64, height: 64 }, tip: { gap: 4 },
});
