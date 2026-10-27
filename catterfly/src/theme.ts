import { Platform, type TextStyle, type ViewStyle } from 'react-native';

/** Catterfly brand palette (from the web app's @theme block). */
export const C = {
  royal: '#3b0a45',
  royalLight: '#5a1868',
  royalDark: '#260530',
  gold: '#d4a661',
  goldLight: '#e9c98d',
  goldDark: '#a97c3f',
  ivory: '#fdf6ec',
  blush: '#b8577a',
  blushLight: '#d98aa4',
  white: '#ffffff',
  emerald: '#059669',
  red: '#ef4444',
} as const;

/** hex + alpha -> rgba() string (replaces Tailwind's `/50` opacity modifiers). */
export function rgba(hex: string, alpha: number): string {
  const h = hex.replace('#', '');
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}
export const ink = (a: number) => rgba(C.royalDark, a); // text-royal-dark/xx
export const roy = (a: number) => rgba(C.royal, a); // royal/xx
export const gld = (a: number) => rgba(C.gold, a); // gold/xx

/** Font families loaded in App.tsx (see useFonts). */
export const FONTS = {
  body: {
    300: 'Poppins_300Light',
    400: 'Poppins_400Regular',
    500: 'Poppins_500Medium',
    600: 'Poppins_600SemiBold',
    700: 'Poppins_700Bold',
  },
  display: {
    400: 'PlayfairDisplay_500Medium',
    500: 'PlayfairDisplay_500Medium',
    600: 'PlayfairDisplay_600SemiBold',
    700: 'PlayfairDisplay_700Bold',
    800: 'PlayfairDisplay_800ExtraBold',
  },
} as const;

export function fontFor(weight: string | number | undefined, display: boolean): string {
  const w = Number(weight === 'bold' ? 700 : weight === 'normal' || weight === undefined ? 400 : weight) || 400;
  if (display) {
    const d = w >= 800 ? 800 : w >= 700 ? 700 : w >= 600 ? 600 : w >= 500 ? 500 : 400;
    return FONTS.display[d];
  }
  const b = w >= 700 ? 700 : w >= 600 ? 600 : w >= 500 ? 500 : w >= 400 ? 400 : 300;
  return FONTS.body[b];
}

/** Cross-platform soft shadow (iOS shadow* + Android elevation). */
export function shadow(elevation: number, color: string = C.royal, opacity = 0.2): ViewStyle {
  return Platform.select<ViewStyle>({
    ios: {
      shadowColor: color,
      shadowOpacity: opacity,
      shadowRadius: elevation * 1.6,
      shadowOffset: { width: 0, height: Math.max(1, elevation * 0.6) },
    },
    default: { elevation, shadowColor: color },
  }) as ViewStyle;
}

/** CSS-style angle (deg) -> expo-linear-gradient start/end points. */
export function grad(deg: number) {
  const rad = (deg * Math.PI) / 180;
  const vx = Math.sin(rad) / 2;
  const vy = -Math.cos(rad) / 2;
  return { start: { x: 0.5 - vx, y: 0.5 - vy }, end: { x: 0.5 + vx, y: 0.5 + vy } };
}

export const GOLD_GRADIENT = [C.goldLight, C.gold, C.goldDark] as const;

export type Style = ViewStyle & TextStyle;
