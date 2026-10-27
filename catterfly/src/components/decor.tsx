/** Shared decorative SVG bits (butterflies, diamonds, sparkles, hanger, flourish). */
import React from 'react';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';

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
