// LOCATION: src/components/decor.tsx   (REPLACE the existing file)
// CHANGE: added RoyalButterfly, ButterflyScatter, HOME_BUTTERFLIES, DESIGNS_BUTTERFLIES and ButterflyDivider (all existing exports kept).
/** Shared decorative SVG bits (butterflies, diamonds, sparkles, hanger, flourish). */
import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';
import { Drift, Flap } from '../ui';

export function WingButterfly({ width = 30, color = '#F4C77A' }: { width?: number; color?: string }) {
  return (
    <Svg width={width} height={width} viewBox="0 0 40 40">
      <Ellipse cx="20" cy="20" rx="1.3" ry="7" fill={color} opacity={0.9} />
      <Path d="M20 15c-3-6-11-8-13-3s3 9 13 6z" fill={color} opacity={0.85} />
      <Path d="M20 24c-2 5-9 7-11 3s2-7 11-5z" fill={color} opacity={0.7} />
      <Path d="M20 15c3-6 11-8 13-3s-3 9-13 6z" fill={color} opacity={0.85} />
      <Path d="M20 24c2 5 9 7 11 3s-2-7-11-5z" fill={color} opacity={0.7} />
    </Svg>
  );
}

export function Sparkle4({ size = 12, color = '#FFFFFF' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 1c0.6 4.4 2.4 7.6 6 9-3.6 1.4-5.4 4.6-6 9-0.6-4.4-2.4-7.6-6-9 3.6-1.4 5.4-4.6 6-9z" fill={color} />
    </Svg>
  );
}

export function GemDiamond({ color, size = 14, opacity = 0.9 }: { color: string; size?: number; opacity?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 1 L18 9 L12 23 L6 9 Z" fill={color} opacity={opacity} />
      <Path d="M12 1 L18 9 L12 12 Z" fill="white" opacity={0.35} />
      <Path d="M6 9 L12 12 L12 23 Z" fill="black" opacity={0.15} />
    </Svg>
  );
}

export function HangerIcon({ size = 32, color = '#e9c98d' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <Circle cx="24" cy="9" r="4" stroke={color} strokeWidth={2.2} />
      <Path d="M24 13v5" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
      <Path
        d="M24 18c-1.6 0-3 1.3-3 3 0 1.1.6 2 1.5 2.6L6 34.5c-1.3.9-2 2.3-2 3.8 0 1 .8 1.7 1.7 1.7h36.6c1 0 1.7-.8 1.7-1.7 0-1.5-.8-2.9-2-3.8L25.5 23.6c.9-.6 1.5-1.5 1.5-2.6 0-1.7-1.4-3-3-3z"
        stroke={color}
        strokeWidth={2.2}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function GoldFlourish({ width = 100 }: { width?: number }) {
  return (
    <Svg width={width} height={(width * 14) / 120} viewBox="0 0 120 14">
      <Path d="M2 7 C 20 1, 34 13, 50 7 C 60 3, 60 3, 70 7 C 86 13, 100 1, 118 7" stroke="#D4AF37" strokeWidth={1.4} fill="none" strokeLinecap="round" />
      <Circle cx="60" cy="7" r="2.6" fill="#D4AF37" />
    </Svg>
  );
}

/** Ornamental rule with centre diamond (used under the Profile / Settings headers). */
export function OrnamentRule({ color = 'rgba(233,201,141,0.5)', width = 300 }: { color?: string; width?: number }) {
  return (
    <Svg width="100%" height={16} viewBox="0 0 300 16" preserveAspectRatio="none" fill="none">
      <Line x1="0" y1="8" x2="128" y2="8" stroke={color} strokeWidth={1} />
      <Path d="M150 2 L156 8 L150 14 L144 8 Z" fill={color} />
      <Line x1="172" y1="8" x2="300" y2="8" stroke={color} strokeWidth={1} />
    </Svg>
  );
}

/** Two-tone flutter butterfly on the Login hero. */
export function FlutterButterfly({ width = 36 }: { width?: number }) {
  return (
    <Svg width={width} height={(width * 46) / 60} viewBox="0 0 60 46">
      <G>
        <Path d="M28 22 C 14 4, -4 4, 2 20 C -2 34, 14 34, 28 24 Z" fill="#C0392B" />
        <Path d="M26 22 C 16 10, 4 10, 8 20 C 5 30, 16 30, 26 23 Z" fill="#F1C40F" opacity={0.85} />
      </G>
      <G>
        <Path d="M32 22 C 46 4, 64 4, 58 20 C 62 34, 46 34, 32 24 Z" fill="#1E824C" />
        <Path d="M34 22 C 44 10, 56 10, 52 20 C 55 30, 44 30, 34 23 Z" fill="#F1C40F" opacity={0.85} />
      </G>
      <Ellipse cx="30" cy="23" rx="2.4" ry="9" fill="#2B1B12" />
      <Circle cx="30" cy="15" r="2" fill="#2B1B12" />
    </Svg>
  );
}

export function TinyButterfly({ width = 24 }: { width?: number }) {
  return (
    <Svg width={width} height={(width * 32) / 40} viewBox="0 0 40 32">
      <Path d="M19 15 C 9 3, -3 5, 2 14 C -1 23, 9 22, 19 16 Z" fill="#D4AF37" />
      <Path d="M18 15 C 11 8, 3 9, 6 14 C 4 20, 11 19, 18 16 Z" fill="#F6E7B0" opacity={0.8} />
      <Path d="M21 15 C 31 3, 43 5, 38 14 C 41 23, 31 22, 21 16 Z" fill="#8E2C6B" />
      <Path d="M22 15 C 29 8, 37 9, 34 14 C 36 20, 29 19, 22 16 Z" fill="#F6E7B0" opacity={0.8} />
      <Ellipse cx="20" cy="15.5" rx="1.6" ry="6" fill="#3A1F0F" />
    </Svg>
  );
}

/** Splash butterfly with a hue-driven gradient (hsl strings are supported by react-native-svg). */
export function HueButterfly({ hue }: { hue: number }) {
  const id = `wing${hue}`;
  return (
    <Svg width={40} height={34} viewBox="0 0 40 34">
      <Defs>
        <SvgGradient id={id} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor={`hsl(${hue}, 85%, 70%)`} />
          <Stop offset="55%" stopColor={`hsl(${hue + 20}, 90%, 60%)`} />
          <Stop offset="100%" stopColor={`hsl(${hue - 15}, 80%, 45%)`} />
        </SvgGradient>
      </Defs>
      <Ellipse cx="20" cy="17" rx="1.4" ry="9" fill="#2a1f10" />
      <Circle cx="20" cy="7.5" r="1.3" fill="#2a1f10" />
      <Path d="M19 12 C 8 2, -3 6, 2 16 C 5 22, 14 21, 19 16 Z" fill={`url(#${id})`} opacity={0.95} />
      <Path d="M19 18 C 11 18, 4 24, 8 29 C 12 32, 17 27, 19 22 Z" fill={`url(#${id})`} opacity={0.8} />
      <Circle cx="9" cy="12" r="1.1" fill="#fff8e7" opacity={0.7} />
      <Path d="M21 12 C 32 2, 43 6, 38 16 C 35 22, 26 21, 21 16 Z" fill={`url(#${id})`} opacity={0.95} />
      <Path d="M21 18 C 29 18, 36 24, 32 29 C 28 32, 23 27, 21 22 Z" fill={`url(#${id})`} opacity={0.8} />
      <Circle cx="31" cy="12" r="1.1" fill="#fff8e7" opacity={0.7} />
    </Svg>
  );
}

/* ------------------------------------------------------------------ */
/* Royal butterflies — gold / purple / blush, used all over Home & Designs */
/* ------------------------------------------------------------------ */
export type ButterflyTone = 'gold' | 'purple' | 'blush';

const TONES: Record<ButterflyTone, { a: string; b: string; c: string; body: string }> = {
  gold: { a: '#f6e2b3', b: '#d4a661', c: '#a97c3f', body: '#7a5427' },
  purple: { a: '#b07ac2', b: '#5a1868', c: '#3b0a45', body: '#260530' },
  blush: { a: '#f3c2d3', b: '#d98aa4', c: '#b8577a', body: '#6e2a45' },
};

let butterflySeq = 0;

/** Detailed butterfly: gradient fore/hind wings, veins, spots, antennae. */
export function RoyalButterfly({ size = 34, tone = 'gold', opacity = 1 }: { size?: number; tone?: ButterflyTone; opacity?: number }) {
  const t = TONES[tone];
  const id = React.useRef(`rb${butterflySeq++}`).current;
  return (
    <Svg width={size} height={size * 0.82} viewBox="0 0 60 49" opacity={opacity}>
      <Defs>
        <SvgGradient id={id} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor={t.a} />
          <Stop offset="55%" stopColor={t.b} />
          <Stop offset="100%" stopColor={t.c} />
        </SvgGradient>
      </Defs>
      {/* upper wings */}
      <Path d="M30 22 C 24 6, 6 -2, 2 12 C -1 22, 14 30, 30 26 Z" fill={`url(#${id})`} />
      <Path d="M30 22 C 36 6, 54 -2, 58 12 C 61 22, 46 30, 30 26 Z" fill={`url(#${id})`} />
      {/* lower wings */}
      <Path d="M30 26 C 18 28, 6 34, 11 43 C 16 50, 27 41, 30 29 Z" fill={`url(#${id})`} opacity={0.88} />
      <Path d="M30 26 C 42 28, 54 34, 49 43 C 44 50, 33 41, 30 29 Z" fill={`url(#${id})`} opacity={0.88} />
      {/* veins + spots */}
      <Path d="M29 23 C 21 17, 13 14, 7 14 M29 24 C 21 22, 14 22, 6 21" stroke="#fff" strokeWidth={0.7} strokeOpacity={0.55} fill="none" />
      <Path d="M31 23 C 39 17, 47 14, 53 14 M31 24 C 39 22, 46 22, 54 21" stroke="#fff" strokeWidth={0.7} strokeOpacity={0.55} fill="none" />
      <Circle cx="12" cy="17" r="2.2" fill="#fff" opacity={0.6} />
      <Circle cx="48" cy="17" r="2.2" fill="#fff" opacity={0.6} />
      <Circle cx="17" cy="37" r="1.6" fill="#fff" opacity={0.5} />
      <Circle cx="43" cy="37" r="1.6" fill="#fff" opacity={0.5} />
      {/* body + antennae */}
      <Ellipse cx="30" cy="27" rx="1.7" ry="9" fill={t.body} />
      <Circle cx="30" cy="17.5" r="2" fill={t.body} />
      <Path d="M29.2 16.5 C 27 10, 24 7, 21 6 M30.8 16.5 C 33 10, 36 7, 39 6" stroke={t.body} strokeWidth={0.9} fill="none" strokeLinecap="round" />
    </Svg>
  );
}

export interface ButterflySpot {
  /** absolute position: numbers = px, strings = % of the parent */
  top?: number | string;
  left?: number | string;
  right?: number | string;
  bottom?: number | string;
  size?: number;
  tone?: ButterflyTone;
  /** static tilt in degrees */
  tilt?: number;
  opacity?: number;
  /** animation phase offset (ms) */
  delay?: number;
}

/** Fluttering, gently drifting butterflies laid over/under a screen. Never intercepts touches. */
export function ButterflyScatter({ items, style }: { items: ButterflySpot[]; style?: StyleProp<ViewStyle> }) {
  return (
    <View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }, style]}>
      {items.map((b, i) => (
        <View key={i} style={{ position: 'absolute', top: b.top as any, left: b.left as any, right: b.right as any, bottom: b.bottom as any, opacity: b.opacity ?? 0.85 }}>
          <Drift
            duration={7000 + (i % 4) * 1500}
            delay={b.delay ?? i * 450}
            path={[[0, 0, b.tilt ?? 0], [6, -9, (b.tilt ?? 0) + 8], [-4, -4, (b.tilt ?? 0) - 6], [0, 0, b.tilt ?? 0]]}
          >
            <Flap duration={900 + (i % 3) * 250} min={0.6}>
              <RoyalButterfly size={b.size ?? 28} tone={b.tone ?? 'gold'} />
            </Flap>
          </Drift>
        </View>
      ))}
    </View>
  );
}

/** Butterflies scattered all around the Home page (positions are % of the scrolling content). */
export const HOME_BUTTERFLIES: ButterflySpot[] = [
  { top: '1.2%', right: 70, size: 22, tone: 'gold', tilt: 14 },
  { top: '9%', left: 6, size: 26, tone: 'blush', tilt: -18 },
  { top: '15%', right: 8, size: 34, tone: 'purple', tilt: 20 },
  { top: '27%', left: 2, size: 30, tone: 'gold', tilt: -10 },
  { top: '36%', right: 4, size: 24, tone: 'blush', tilt: 24 },
  { top: '46%', left: 8, size: 36, tone: 'purple', tilt: -22 },
  { top: '55%', right: 12, size: 28, tone: 'gold', tilt: 12 },
  { top: '65%', left: 3, size: 24, tone: 'blush', tilt: -14 },
  { top: '74%', right: 2, size: 38, tone: 'gold', tilt: 18 },
  { top: '84%', left: 10, size: 30, tone: 'purple', tilt: -8 },
  { top: '92%', right: 22, size: 26, tone: 'blush', tilt: 16 },
  { top: '96%', left: '40%', size: 22, tone: 'gold', tilt: -12 },
];

/** Butterflies for the Designs page header / hero zone. */
export const DESIGNS_BUTTERFLIES: ButterflySpot[] = [
  { top: 6, right: 128, size: 20, tone: 'gold', tilt: 16 },
  { top: 34, right: 66, size: 15, tone: 'blush', tilt: -12 },
];

/** Gold hairline with a butterfly in the middle — section divider. */
export function ButterflyDivider({ tone = 'gold', width = '100%' }: { tone?: ButterflyTone; width?: number | string }) {
  return (
    <View style={{ width: width as any, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View style={{ flex: 1, height: 1, backgroundColor: 'rgba(212,166,97,0.55)' }} />
      <RoyalButterfly size={24} tone={tone} />
      <View style={{ flex: 1, height: 1, backgroundColor: 'rgba(212,166,97,0.55)' }} />
    </View>
  );
}