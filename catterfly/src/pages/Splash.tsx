// LOCATION: src/pages/Splash.tsx   (REPLACE the existing file)
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';
import { StatusBar } from 'expo-status-bar';
import { Silk, FadeUp, Flap, Txt, useLoop } from '../ui';
import { Logo } from '../components/layout';
import { HueButterfly } from '../components/decor';
import { useNavigate } from '../nav/router';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { C } from '../theme';

/** Samples a chain of cubic beziers ("M0,0 C … C …") into evenly spaced points. */
function samplePath(d: string, perSegment = 8) {
  const n = (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
  const [x0, y0] = n;
  const pts: { x: number; y: number }[] = [{ x: x0, y: y0 }];
  let px = x0;
  let py = y0;
  for (let i = 2; i + 5 < n.length + 0; i += 6) {
    const [c1x, c1y, c2x, c2y, ex, ey] = n.slice(i, i + 6);
    for (let s = 1; s <= perSegment; s++) {
      const t = s / perSegment;
      const u = 1 - t;
      pts.push({
        x: u * u * u * px + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * ex,
        y: u * u * u * py + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * ey,
      });
    }
    px = ex;
    py = ey;
  }
  return pts;
}

// Each path starts and ends at (0,0) — the logo's centre — so the burst reads as coming out of the logo.
const BURSTS = [
  { d: 'M0,0 C 60,-20 150,-10 195,45 C 235,90 220,170 145,195 C 90,213 15,180 8,110 C 2,55 -25,18 0,0', delay: 0, duration: 2400, scale: 1, hue: 44 },
  { d: 'M0,0 C 45,60 125,80 155,155 C 180,212 130,265 60,252 C -2,240 -42,188 -30,118 C -20,60 -28,20 0,0', delay: 0, duration: 2500, scale: 0.75, hue: 330 },
  { d: 'M0,0 C -18,72 22,155 -10,222 C -35,278 -112,272 -142,210 C -168,155 -142,88 -80,58 C -40,38 -18,15 0,0', delay: 50, duration: 2300, scale: 0.85, hue: 190 },
  { d: 'M0,0 C -62,50 -145,60 -185,132 C -215,188 -172,252 -100,242 C -40,232 2,180 -8,110 C -14,60 -20,20 0,0', delay: 50, duration: 2600, scale: 0.6, hue: 20 },
  { d: 'M0,0 C -72,-10 -155,10 -195,-42 C -230,-88 -195,-165 -122,-165 C -60,-165 -8,-112 -18,-50 C -24,-20 -10,-5 0,0', delay: 100, duration: 2400, scale: 0.9, hue: 280 },
  { d: 'M0,0 C -52,-62 -135,-72 -165,-145 C -190,-200 -142,-255 -70,-238 C -8,-222 22,-172 12,-102 C 6,-56 6,-20 0,0', delay: 100, duration: 2500, scale: 0.65, hue: 205 },
  { d: 'M0,0 C 10,-72 -32,-155 12,-220 C 42,-270 115,-265 138,-205 C 158,-152 132,-86 72,-60 C 36,-46 16,-15 0,0', delay: 0, duration: 2200, scale: 0.8, hue: 50 },
  { d: 'M0,0 C 62,-52 145,-58 180,-130 C 210,-185 168,-250 96,-234 C 35,-218 5,-168 16,-102 C 22,-56 10,-20 0,0', delay: 50, duration: 2600, scale: 0.7, hue: 350 },
];

function Butterfly({ spec }: { spec: (typeof BURSTS)[number] }) {
  const pts = useMemo(() => samplePath(spec.d), [spec.d]);
  const fly = useRef(new Animated.Value(0)).current;
  const bob = useLoop(1100, { reverse: true });
  useEffect(() => {
    Animated.timing(fly, { toValue: 1, duration: spec.duration, delay: spec.delay, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  }, [fly, spec]);
  const input = pts.map((_, i) => i / (pts.length - 1));
  // burstPulse: hidden → pop to full size almost immediately → stay → ease down while returning to centre
  const pulseIn = [0, 0.1, 0.2, 0.8, 1];
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: '50%',
        left: '50%',
        width: 40,
        height: 34,
        marginTop: -17,
        marginLeft: -20,
        zIndex: 1,
        opacity: fly.interpolate({ inputRange: pulseIn, outputRange: [0, 1, 1, 1, 0.5] }),
        transform: [
          { translateX: fly.interpolate({ inputRange: input, outputRange: pts.map((p) => p.x) }) },
          { translateY: fly.interpolate({ inputRange: input, outputRange: pts.map((p) => p.y) }) },
          { translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, -6] }) },
          { scale: fly.interpolate({ inputRange: pulseIn, outputRange: [0.15 * spec.scale, 1.15 * spec.scale, spec.scale, spec.scale, 0.4 * spec.scale] }) },
        ],
      }}
    >
      <Flap duration={350} min={0.35}>
        <HueButterfly hue={spec.hue} />
      </Flap>
    </Animated.View>
  );
}

const RIBBON = 'M130,10 C210,10 250,60 250,130 C250,200 210,250 130,250 C50,250 10,200 10,130 C10,60 50,10 130,10 M130,45 C185,45 215,80 215,130 C215,180 185,215 130,215 C75,215 45,180 45,130 C45,80 75,45 130,45';
const RIBBON_LEN = 1300;
const AnimatedPath = Animated.createAnimatedComponent(Path);

/** Satin ribbon that draws itself around the logo. */
function SatinWrap() {
  const draw = useRef(new Animated.Value(RIBBON_LEN)).current;
  const fade = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(fade, { toValue: 1, duration: 400, useNativeDriver: true }).start();
    Animated.timing(draw, { toValue: 0, duration: 1800, easing: Easing.bezier(0.65, 0, 0.35, 1), useNativeDriver: false }).start();
  }, [draw, fade]);
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', opacity: fade }}>
      <Svg width={260} height={260} viewBox="0 0 260 260">
        <Defs>
          <SvgGradient id="satinSheen" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#fff8e7" stopOpacity={0.15} />
            <Stop offset="45%" stopColor="#f4d78a" stopOpacity={0.9} />
            <Stop offset="55%" stopColor="#fffdf5" stopOpacity={1} />
            <Stop offset="65%" stopColor="#e6b85c" stopOpacity={0.9} />
            <Stop offset="100%" stopColor="#fff8e7" stopOpacity={0.15} />
          </SvgGradient>
        </Defs>
        <AnimatedPath d={RIBBON} fill="none" stroke="url(#satinSheen)" strokeWidth={7} strokeLinecap="round" strokeDasharray={[RIBBON_LEN, RIBBON_LEN]} strokeDashoffset={draw} />
      </Svg>
    </Animated.View>
  );
}

export default function Splash() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { isReady, isAuthenticated } = useAuth();
  const [minElapsed, setMinElapsed] = useState(false);

  // keep the splash animation for its full length…
  useEffect(() => {
    const timer = setTimeout(() => setMinElapsed(true), 2600);
    return () => clearTimeout(timer);
  }, []);

  // …then, once the saved session has been read: valid session => straight to Home (no OTP), else Login.
  useEffect(() => {
    if (!minElapsed || !isReady) return;
    navigate(isAuthenticated ? '/home' : '/login', { replace: true });
  }, [minElapsed, isReady, isAuthenticated, navigate]);

  return (
    <Silk style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 }}>
      <StatusBar style="light" />
      {/* All butterflies burst from the logo's centre at the moment the ribbon starts drawing. */}
      {BURSTS.map((b, i) => (
        <Butterfly key={i} spec={b} />
      ))}
      <FadeUp style={{ width: 260, height: 260, alignItems: 'center', justifyContent: 'center', zIndex: 2 }}>
        <SatinWrap />
        <Logo size={190} />
      </FadeUp>
      <FadeUp delay={600} style={{ marginTop: 32 }}>
        <Txt style={{ color: 'rgba(253,246,236,0.7)', fontSize: 12, letterSpacing: 3.6, textTransform: 'uppercase', textAlign: 'center' }}>{t('splashTagline')}</Txt>
      </FadeUp>
    </Silk>
  );
}
void StyleSheet;
void C;