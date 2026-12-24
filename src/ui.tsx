import React, { useContext, useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Word } from './domain';
import type { Palette, Shape } from './design';
import { EMOJI_IMAGES } from './emojiImages';
import { MotionContext, useShape, useTheme } from './theme';

export const focusable = Platform.OS === 'web' ? { tabIndex: -1 as const } : {};
/** After the screen changes, keyboard and screen-reader focus go to its heading, not to nowhere. */
export function focusHeading(heading: React.ComponentRef<typeof Text> | null) {
  if (!heading) return;
  if (Platform.OS === 'web') (heading as unknown as HTMLElement).focus({ preventScroll: true });
  else AccessibilityInfo.sendAccessibilityEvent(heading, 'focus');
}
/** The app's only motion: a new picture fades in where it stays. No movement, no bounce, and it can be tapped at once. */
export function FadeIn({ children }: { children: React.ReactNode }) {
  const motion = useContext(MotionContext);
  const opacity = useRef(new Animated.Value(motion ? 0 : 1)).current;
  useEffect(() => {
    if (!motion) { opacity.setValue(1); return; }
    const fade = Animated.timing(opacity, { toValue: 1, duration: 250, easing: Easing.inOut(Easing.ease), useNativeDriver: Platform.OS !== 'web' });
    fade.start();
    return () => fade.stop();
  }, [motion, opacity]);
  return <Animated.View style={{ opacity }}>{children}</Animated.View>;
}
export function Action({ title, onPress, secondary = false, disabled = false, selected, testID }: {
  title: string; onPress: () => void; secondary?: boolean; disabled?: boolean; selected?: boolean; testID?: string;
}) {
  const colors = useTheme();
  const shape = useShape();
  const styles = createStyles(colors, shape);
  return <Pressable testID={testID} accessibilityRole="button" accessibilityState={{ disabled, selected }} aria-pressed={selected} disabled={disabled}
    onPress={onPress} style={({ pressed }) => [styles.action, secondary && styles.secondary, disabled && { opacity: 0.55 }, pressed && { borderColor: colors.ink }]}>
    <Text style={[styles.actionText, secondary && { color: colors.primary }]}>{title}</Text>
  </Pressable>;
}
/** `chosen` cards are already in the sentence: tapping removes them. `compact` only sets the size. */
export function WordCard({ word, armed = false, onPress, chosen = false, compact = false, width, position }: {
  word: Word; armed?: boolean; onPress: () => void; chosen?: boolean; compact?: boolean; width?: number; position?: number;
}) {
  const colors = useTheme();
  const shape = useShape();
  const styles = createStyles(colors, shape);
  const hint = chosen ? '' : armed ? '✓ แตะอีกครั้ง' : word.audioUri ? '♫ เสียงของฉัน' : '';
  const name = word.label || `บัตรคำรูปภาพ ${position ?? ''}`;
  return <Pressable testID={`${chosen ? 'selected' : 'word'}-${word.id}`} accessibilityRole="button" accessibilityLabel={hint ? `${name} ${hint}` : name}
    accessibilityHint={chosen ? 'แตะเพื่อลบคำนี้และเลือกใหม่' : armed ? 'แตะอีกครั้งเพื่อเลือกคำนี้' : 'แตะเพื่อฟังเสียง แล้วแตะอีกครั้งเพื่อเลือก'}
    accessibilityState={{ selected: armed }} aria-pressed={chosen ? undefined : armed} onPress={onPress}
    style={({ pressed }) => [styles.card, compact && styles.compact, armed && styles.armed, width !== undefined && { width }, pressed && { borderColor: colors.ink }]}>
    {word.imageUri ? <Image source={{ uri: word.imageUri }} style={compact ? styles.smallImage : styles.image} accessibilityIgnoresInvertColors />
      : EMOJI_IMAGES[word.emoji] ? <Image source={EMOJI_IMAGES[word.emoji]} style={{ width: compact ? 44 : 96, height: compact ? 44 : 96 }} accessibilityIgnoresInvertColors />
      : <Text style={{ fontSize: compact ? 30 : 48 }}>{word.emoji}</Text>}
    {!!word.label && <Text style={[styles.label, compact && { fontSize: 17 }]}>{word.label}</Text>}
    {/* The line is always there, so the picture does not move when the hint appears. */}
    {!chosen && <Text style={styles.hint}>{hint || ' '}</Text>}
  </Pressable>;
}
export function Notice({ children }: { children: React.ReactNode }) {
  const colors = useTheme();
  const shape = useShape();
  const styles = createStyles(colors, shape);
  return <View accessibilityLiveRegion="polite" style={styles.notice}><Text style={styles.noticeText}>{children}</Text></View>;
}
const createStyles = (colors: Palette, shape: Shape) => StyleSheet.create({
  action: { borderWidth: shape.border, borderColor: colors.primary, backgroundColor: colors.primary, borderRadius: shape.button, ...shape.shadow, paddingHorizontal: 22, paddingVertical: 18, minHeight: 60, alignItems: 'center', justifyContent: 'center', marginVertical: 4 },
  secondary: { backgroundColor: colors.soft, borderWidth: shape.border, borderColor: colors.line, elevation: 0, shadowOpacity: 0 },
  actionText: { color: colors.onPrimary, fontSize: 19, fontWeight: '700', textAlign: 'center' },
  card: { minHeight: 196, backgroundColor: colors.surface, borderRadius: shape.card, borderWidth: shape.border, borderColor: colors.line, ...shape.shadow, alignItems: 'center', justifyContent: 'center', padding: 12, gap: 6 },
  compact: { minHeight: 96, borderRadius: shape.compact, padding: 6, gap: 4 },
  armed: { borderWidth: 3, padding: 12 + shape.border - 3, borderColor: colors.primary, backgroundColor: colors.selected },
  image: { width: 96, height: 96, borderRadius: 14 },
  smallImage: { width: 44, height: 44, borderRadius: 10 },
  label: { color: colors.ink, fontSize: 23, fontWeight: '700', textAlign: 'center' },
  hint: { color: colors.primary, fontSize: 15, lineHeight: 24, textAlign: 'center' },
  notice: { backgroundColor: colors.soft, borderRadius: shape.chip === 100 ? 24 : 16, borderWidth: 1, borderColor: colors.line, padding: 14, marginVertical: 8 },
  noticeText: { color: colors.ink, fontSize: 16, lineHeight: 25 },
});
