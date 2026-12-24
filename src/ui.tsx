import React, { useContext, useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, Platform, Pressable, StyleSheet, View } from 'react-native';
import type { Word } from './domain';
import type { Palette, Shape } from './design';
import { EMOJI_IMAGES } from './emojiImages';
import { CardContext, LabelContext, MotionContext, useShape, useTheme } from './theme';
import { Text } from './text';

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
export function Picture({ word, size }: { word: Pick<Word, 'emoji' | 'imageUri'>; size: number }) {
  if (word.imageUri) return <Image source={{ uri: word.imageUri }} style={{ width: size, height: size, borderRadius: Math.round(size / 6) }} accessibilityIgnoresInvertColors />;
  const image = EMOJI_IMAGES[word.emoji];
  return image ? <Image source={image} style={{ width: size, height: size }} accessibilityIgnoresInvertColors /> : <Text style={{ fontSize: size * 0.6 }}>{word.emoji}</Text>;
}
export const wordName = (word: Word) => word.label || 'บัตรคำรูปภาพ';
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
/** `chosen` cards are already in the sentence: tapping removes them. `compact` only sets the size.
 * `note` is for cards outside the sentence: one tap acts, and the note replaces the tap-again hint. */
export function WordCard({ word, armed = false, onPress, chosen = false, compact = false, width, position, note }: {
  word: Word; armed?: boolean; onPress: () => void; chosen?: boolean; compact?: boolean; width?: number; position?: number; note?: string;
}) {
  const colors = useTheme();
  const shape = useShape();
  const styles = createStyles(colors, shape);
  const size = useContext(CardContext);
  const showLabel = useContext(LabelContext);
  const plain = note !== undefined;
  const hint = plain ? note : chosen ? '' : armed ? '✓ แตะอีกครั้ง' : word.audioUri ? '♫ เสียงของฉัน' : '';
  const name = word.label || `บัตรคำรูปภาพ ${position ?? ''}`;
  return <Pressable testID={`${chosen ? 'selected' : 'word'}-${word.id}`} accessibilityRole="button" accessibilityLabel={hint ? `${name} ${hint}` : name}
    accessibilityHint={plain ? undefined : chosen ? 'แตะเพื่อลบคำนี้และเลือกใหม่' : armed ? 'แตะอีกครั้งเพื่อเลือกคำนี้' : 'แตะเพื่อฟังเสียง แล้วแตะอีกครั้งเพื่อเลือก'}
    accessibilityState={{ selected: armed }} aria-pressed={chosen || (plain && !armed) ? undefined : armed} onPress={onPress}
    style={({ pressed }) => [styles.card, { minHeight: size.height, padding: size.inset + (armed ? shape.border - 3 : 0) }, armed && styles.armed, compact && styles.compact, width !== undefined && { width }, pressed && { borderColor: colors.ink }]}>
    <Picture word={word} size={compact ? 44 : Math.min(size.picture, (width ?? Infinity) - 2 * (size.inset + shape.border))} />
    {!!word.label && showLabel && <Text style={[styles.label, { fontSize: size.label }, compact && { fontSize: 17 }]}>{word.label}</Text>}
    {/* The line is always there, so the picture does not move when the hint appears. */}
    {!chosen && <Text style={[styles.hint, { fontSize: size.hint }]}>{hint || ' '}</Text>}
  </Pressable>;
}
export function Notice({ children }: { children: React.ReactNode }) {
  const colors = useTheme();
  const shape = useShape();
  const styles = createStyles(colors, shape);
  return <View accessibilityLiveRegion="polite" style={styles.notice}><Text style={styles.noticeText}>{children}</Text></View>;
}
/** The heading of a screen inside a tab. Focus moves to it when the screen opens. */
export function ScreenHeading({ children, level = 2 }: { children: string; level?: 1 | 2 }) {
  const colors = useTheme();
  const heading = useRef<React.ComponentRef<typeof Text>>(null);
  useEffect(() => focusHeading(heading.current), []);
  return <Text ref={heading} {...focusable} accessibilityRole="header" aria-level={level} style={{ fontSize: 29, color: colors.ink, fontWeight: '800' }}>{children}</Text>;
}
export function Body({ children }: { children: React.ReactNode }) {
  return <Text style={{ fontSize: 17, lineHeight: 28, color: useTheme().muted }}>{children}</Text>;
}
/** For an adult: which cards the child sees. */
export function ShowHide({ cards, hidden, onHidden, width, disabled = false }: { cards: Word[]; hidden: string[]; onHidden: (next: string[]) => void; width: number; disabled?: boolean }) {
  return <Cards>{cards.map((word, i) => {
    const off = hidden.includes(word.id);
    return <WordCard key={word.id} word={word} armed={!off} note={off ? '✕ ซ่อนอยู่' : '✓ แสดง'} width={width} position={i + 1}
      onPress={() => { if (!disabled) onHidden(off ? hidden.filter(id => id !== word.id) : [...hidden, word.id]); }} />;
  })}</Cards>;
}
export function SmallButton({ title, label, onPress }: { title: string; label: string; onPress: () => void }) {
  const colors = useTheme();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    style={{ width: 48, height: 48, borderRadius: 24, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', borderColor: colors.line, backgroundColor: colors.soft }}>
    <Text style={{ color: colors.primary, fontSize: 18, fontWeight: '700' }}>{title}</Text>
  </Pressable>;
}
export function Cards({ children }: { children: React.ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{children}</View>;
}
const createStyles = (colors: Palette, shape: Shape) => StyleSheet.create({
  action: { borderWidth: shape.border, borderColor: colors.primary, backgroundColor: colors.primary, borderRadius: shape.button, ...shape.shadow, paddingHorizontal: 22, paddingVertical: 18, minHeight: 60, alignItems: 'center', justifyContent: 'center', marginVertical: 4 },
  secondary: { backgroundColor: colors.soft, borderWidth: shape.border, borderColor: colors.line, elevation: 0, shadowOpacity: 0 },
  actionText: { color: colors.onPrimary, fontSize: 19, fontWeight: '700', textAlign: 'center' },
  card: { backgroundColor: colors.surface, borderRadius: shape.card, borderWidth: shape.border, borderColor: colors.line, ...shape.shadow, alignItems: 'center', justifyContent: 'center', gap: 6 },
  compact: { minHeight: 96, borderRadius: shape.compact, padding: 6, gap: 4 },
  armed: { borderWidth: 3, borderColor: colors.primary, backgroundColor: colors.selected },
  label: { color: colors.ink, fontWeight: '700', textAlign: 'center' },
  hint: { color: colors.primary, lineHeight: 24, textAlign: 'center' },
  notice: { backgroundColor: colors.soft, borderRadius: shape.chip === 100 ? 24 : 16, borderWidth: 1, borderColor: colors.line, padding: 14, marginVertical: 8 },
  noticeText: { color: colors.ink, fontSize: 16, lineHeight: 25 },
});
