export const PALETTES = {
  sage: { name: 'เขียวอ่อน', ink: '#173C39', muted: '#425C57', primary: '#146B5C', paper: '#F4F7F2', surface: '#FAFCF8', soft: '#E3EEE6', selected: '#E6F3DF', line: '#748A80', onPrimary: '#FFFFFF', notice: '#FFF0CF', noticeInk: '#69480E' },
  sand: { name: 'ครีมอุ่น', ink: '#42352B', muted: '#665649', primary: '#765236', paper: '#F7F2E9', surface: '#FFFAF1', soft: '#EEE3D3', selected: '#F4DFC0', line: '#93816D', onPrimary: '#FFFFFF', notice: '#FFF0CF', noticeInk: '#69480E' },
  slate: { name: 'ฟ้าเทา', ink: '#263B4A', muted: '#475E6D', primary: '#365F7D', paper: '#EFF3F6', surface: '#F9FBFD', soft: '#E0E8F0', selected: '#D5E5F4', line: '#7B8D9C', onPrimary: '#FFFFFF', notice: '#FFF0CF', noticeInk: '#69480E' },
  lavender: { name: 'ม่วงอ่อน', ink: '#332B47', muted: '#574D6E', primary: '#5E4A8C', paper: '#F5F2FA', surface: '#FCFAFF', soft: '#E9E2F4', selected: '#E3D8F5', line: '#85799B', onPrimary: '#FFFFFF', notice: '#FFF0CF', noticeInk: '#69480E' },
  rose: { name: 'ชมพูหม่น', ink: '#452C34', muted: '#684B55', primary: '#8A4259', paper: '#FAF2F4', surface: '#FFFAFB', soft: '#F3E1E6', selected: '#F6D9E1', line: '#987782', onPrimary: '#FFFFFF', notice: '#FFF0CF', noticeInk: '#69480E' },
  contrast: { name: 'ตัดกันชัด', ink: '#000000', muted: '#2B2B2B', primary: '#00307A', paper: '#FFFFFF', surface: '#FFFFFF', soft: '#EFEFEF', selected: '#FFE98A', line: '#000000', onPrimary: '#FFFFFF', notice: '#FFF0CF', noticeInk: '#4A3000' },
} as const;
export type PaletteId = keyof typeof PALETTES;
export type Palette = { [K in keyof typeof PALETTES.sage]: string };
export const MIN_TOUCH_SIZE = 48;
export const TEXT_SIZES = { normal: { name: 'ปกติ', scale: 1 }, large: { name: 'ใหญ่', scale: 1.2 }, xlarge: { name: 'ใหญ่มาก', scale: 1.4 } } as const;
export type TextSize = keyof typeof TEXT_SIZES;

/** Medium gives a phone two cards per row, small about three, large one. `min` and `max` set the columns; the rest is drawn inside the card. */
export const CARD_SIZES = {
  small: { name: 'เล็ก', min: 96, max: 6, card: { picture: 60, label: 18, hint: 12, height: 144, inset: 8 } },
  medium: { name: 'ปกติ', min: 146, max: 4, card: { picture: 96, label: 23, hint: 15, height: 196, inset: 12 } },
  large: { name: 'ใหญ่', min: 240, max: 3, card: { picture: 168, label: 32, hint: 15, height: 284, inset: 12 } },
} as const;
export type CardSize = keyof typeof CARD_SIZES;

/** Use actual content width, including safe-area insets and text scaling. */
export function layoutFor(width: number, fontScale = 1, insetLeft = 0, insetRight = 0, size: CardSize = 'medium') {
  const scale = Number.isFinite(fontScale) ? Math.max(1, fontScale) : 1;
  const available = Math.max(1, Math.min(1100, width - insetLeft - insetRight));
  const padding = available < 360 ? 12 : 20;
  const contentWidth = Math.max(1, available - padding * 2);
  const { min, max } = CARD_SIZES[size];
  const minCardWidth = min * scale;
  const columns = Math.max(1, Math.min(max, Math.floor((contentWidth + 12) / (minCardWidth + 12))));
  return { padding, contentWidth, columns, cardWidth: (contentWidth - 12 * (columns - 1)) / columns };
}

export function contrastRatio(a: string, b: string) {
  const luminance = (hex: string) => {
    const [r, g, blue] = [1, 3, 5].map(i => {
      const v = parseInt(hex.slice(i, i + 2), 16) / 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * blue;
  };
  const values = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

export type Look = 'calm' | 'soft';
export type Shape = { button: number; card: number; compact: number; chip: number; panel: number; border: number; shadow: object };
export type CardShape = { picture: number; label: number; hint: number; height: number; inset: number };
const SOFT_SHADOW = { shadowColor: '#0B1F1A', shadowOpacity: 0.12, shadowRadius: 18, shadowOffset: { width: 0, height: 6 }, elevation: 3 };
/**
 * "calm": flat, solid, no shadows (default; least visual noise).
 * "soft": rounder capsules with soft shadows. Material 3 proportions on Android, iOS 26-style proportions on iOS.
 */
export function shapeFor(look: Look, os: string): Shape {
  const ios = os === 'ios';
  if (look === 'soft') return ios
    ? { button: 100, card: 30, compact: 22, chip: 100, panel: 34, border: 1, shadow: SOFT_SHADOW }
    : { button: 100, card: 20, compact: 16, chip: 12, panel: 28, border: 1.5, shadow: SOFT_SHADOW };
  return ios
    ? { button: 100, card: 24, compact: 18, chip: 100, panel: 24, border: 1.5, shadow: {} }
    : { button: 100, card: 16, compact: 12, chip: 12, panel: 20, border: 1.5, shadow: {} };
}
