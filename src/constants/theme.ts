import { Platform } from 'react-native';

export const Colors = {
  background: '#FFF8E9',
  surface: '#FFFDF7',
  surfaceRaised: '#F4E7D4',
  border: '#DDCDB9',
  text: '#382022',
  textSecondary: '#735143',
  textMuted: '#806553',
  accent: '#A33914',
  onAccent: '#FFFDF7',
  accentSoft: '#FFE1B7',
  caramel: '#FFBC58',
  orange: '#F66B35',
  success: '#336249',
  danger: '#AE2837',
} as const;

export const Fonts = {
  display: 'Inter_800ExtraBold',
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  extrabold: 'Inter_800ExtraBold',
} as const;

export function interFamily(weight?: string | number) {
  const w = Number(weight === 'bold' ? 700 : weight === 'normal' || weight == null ? 400 : weight);
  if (w >= 800) return Fonts.extrabold;
  if (w >= 700) return Fonts.bold;
  if (w >= 600) return Fonts.semibold;
  if (w >= 500) return Fonts.medium;
  return Fonts.regular;
}

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const Radius = {
  sm: 10,
  md: 16,
  lg: 24,
  pill: 999,
} as const;

/** Height taken by the native tab bar, added on top of the bottom safe-area inset. */
export const TabBarInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
