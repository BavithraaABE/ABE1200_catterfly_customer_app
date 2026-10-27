import React, { useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Sheen, Spinner, Txt } from '../ui';
import { useNavigate } from '../nav/router';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { shadow, fontFor } from '../theme';

const COLORS = { royalPurple: '#3B0A45', richGold: '#D4A661', richGoldLight: '#E8C88F', ivory: '#FDF6EC' };

/** Lighten (positive) / darken (negative) a hex colour via HSL. */
function shade(hex: string, amount: number): string {
  const c = hex.replace('#', '');
  const r = parseInt(c.substring(0, 2), 16) / 255;
  const g = parseInt(c.substring(2, 4), 16) / 255;
  const b = parseInt(c.substring(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      default: h = (r - g) / d + 4;
    }
    h /= 6;
  }
  const newL = Math.min(1, Math.max(0, l + amount));
  const hue2rgb = (p: number, q: number, t: number) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  let nr: number, ng: number, nb: number;
  if (s === 0) nr = ng = nb = newL;
  else {
    const q = newL < 0.5 ? newL * (1 + s) : newL + s - newL * s;
    const p = 2 * newL - q;
    nr = hue2rgb(p, q, h + 1 / 3);
    ng = hue2rgb(p, q, h);
    nb = hue2rgb(p, q, h - 1 / 3);
  }
  const toHex = (v: number) => Math.round(v * 255).toString(16).padStart(2, '0');
  return `#${toHex(nr)}${toHex(ng)}${toHex(nb)}`;
}

const easeOut = (t: number) => 1 - Math.pow(1 - t, 2);
const easeIn = (t: number) => t * t;

function makeButterflies(count = 7) {
  return Array.from({ length: count }, () => ({
    angle: -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 0.95,
    distance: 46 + Math.random() * 46,
    size: 14 + Math.random() * 10,
    delay: Math.random() * 0.25,
    wobble: (Math.random() - 0.5) * 1.4,
    spin: (Math.random() - 0.5) * 3.0,
  }));
}

/** Gold-framed satin button that releases a flutter of butterflies on tap. */
export function SatinButterflyButton({
  label,
  loading = false,
  onPress,
  disabled = false,
  height = 56,
}: {
  label: string;
  loading?: boolean;
  onPress: () => void;
  disabled?: boolean;
  height?: number;
}) {
  const enabled = !disabled && !loading;
  const butterflies = useMemo(() => makeButterflies(7), []);
  const p = useRef(new Animated.Value(0)).current;
  const [bursting, setBursting] = useState(false);

  const runBurst = () => {
    p.setValue(0);
    setBursting(true);
    Animated.timing(p, { toValue: 1, duration: 900, easing: Easing.linear, useNativeDriver: true }).start(() => setBursting(false));
  };

  const STEPS = 12;
  const input = Array.from({ length: STEPS + 1 }, (_, i) => i / STEPS);

  return (
    <Pressable
      disabled={!enabled}
      onPress={() => {
        runBurst();
        onPress();
      }}
      style={({ pressed }) => ({ height, width: '100%', opacity: enabled || loading ? 1 : 0.55, transform: [{ scale: pressed ? 0.97 : 1 }] })}
    >
      <LinearGradient
        colors={[COLORS.richGoldLight, COLORS.richGold, shade(COLORS.richGold, -0.12), COLORS.richGoldLight]}
        locations={[0, 0.35, 0.7, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[{ ...StyleSheet.absoluteFill, borderRadius: 18, padding: 2 }, shadow(8, COLORS.richGold, 0.6)]}
      >
        <View style={{ flex: 1, borderRadius: 16, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
          <LinearGradient
            colors={[shade(COLORS.royalPurple, 0.14), COLORS.royalPurple, shade(COLORS.royalPurple, -0.18)]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <Sheen period={2600} delay={0} opacity={0.5} />
          {loading ? <Spinner /> : <Txt style={{ color: '#fff', fontWeight: '700', fontSize: 15.5, letterSpacing: 0.3 }}>{label}</Txt>}
        </View>
      </LinearGradient>

      {bursting && (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          {butterflies.map((b, i) => {
            const at = (pp: number) => {
              const raw = Math.min(1, Math.max(0, (pp - b.delay) / (1 - b.delay)));
              const e = easeOut(raw);
              const dist = b.distance * e;
              return {
                dx: Math.cos(b.angle) * dist + Math.sin(e * Math.PI * 2) * 8 * b.wobble,
                dy: Math.sin(b.angle) * dist - e * 10,
                scale: 0.4 + 0.6 * (1 - e),
                rot: (e * b.spin * 180) / Math.PI,
                fade: Math.max(0, 1 - easeIn(raw)),
              };
            };
            const samples = input.map(at);
            return (
              <Animated.View
                key={i}
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: '50%',
                  marginLeft: -b.size / 2,
                  marginTop: -b.size / 2,
                  opacity: p.interpolate({ inputRange: input, outputRange: samples.map((s) => s.fade) }),
                  transform: [
                    { translateX: p.interpolate({ inputRange: input, outputRange: samples.map((s) => s.dx) }) },
                    { translateY: p.interpolate({ inputRange: input, outputRange: samples.map((s) => s.dy) }) },
                    { rotate: p.interpolate({ inputRange: input, outputRange: samples.map((s) => `${s.rot}deg`) }) },
                    { scale: p.interpolate({ inputRange: input, outputRange: samples.map((s) => s.scale) }) },
                  ],
                }}
              >
                <Txt style={{ fontSize: b.size }}>🦋</Txt>
              </Animated.View>
            );
          })}
        </View>
      )}
    </Pressable>
  );
}

export default function OtpVerifyScreen() {
  const navigate = useNavigate();
  const { verifyOtp } = useAuth();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const [otp, setOtp] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [focus, setFocus] = useState(false);

  const handleVerify = async () => {
    setLoading(true);
    setError(null);
    const ok = await verifyOtp(otp.trim());
    setLoading(false);
    if (!ok) {
      setError(t('otpError'));
      return;
    }
    navigate('/home', { reset: true });
  };

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.royalPurple, paddingTop: insets.top }}>
      <StatusBar style="light" />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 4 }}>
        <Pressable onPress={() => navigate(-1)} accessibilityLabel={t('otpBackAria')} hitSlop={10}>
          <Txt style={{ color: '#fff', fontSize: 22 }}>←</Txt>
        </Pressable>
        <Txt style={{ color: '#fff', fontWeight: '700', fontSize: 17 }}>{t('otpVerifyTitle')}</Txt>
      </View>

      <View style={{ flex: 1, paddingHorizontal: 24, paddingTop: 12, paddingBottom: 24 }}>
        <View style={{ alignItems: 'center', marginTop: 8 }}>
          <LinearGradient
            colors={[COLORS.richGoldLight, COLORS.richGold]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[{ width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center' }, shadow(10, COLORS.richGold, 0.7)]}
          >
            <Txt style={{ fontSize: 34 }}>✉️</Txt>
          </LinearGradient>
        </View>

        <Txt display style={{ textAlign: 'center', color: '#fff', fontSize: 20, fontWeight: '800', marginTop: 22 }}>{t('otpEnterCode')}</Txt>
        <Txt style={{ textAlign: 'center', color: 'rgba(255,255,255,0.75)', fontSize: 13, marginTop: 8 }}>{t('otpSubtitle')}</Txt>

        <View
          style={[
            { marginTop: 28, backgroundColor: COLORS.ivory, borderRadius: 24, paddingTop: 24, paddingHorizontal: 20, paddingBottom: 20, borderWidth: 1.1, borderColor: `${COLORS.richGold}66` },
            shadow(10, '#000', 0.3),
          ]}
        >
          <TextInput
            value={otp}
            onChangeText={(v) => setOtp(v.replace(/\D/g, '').slice(0, 6))}
            keyboardType="number-pad"
            maxLength={6}
            placeholder={t('otpPlaceholder')}
            placeholderTextColor="rgba(59,10,69,0.3)"
            onFocus={() => setFocus(true)}
            onBlur={() => setFocus(false)}
            style={{
              textAlign: 'center',
              fontFamily: fontFor(700, false),
              fontSize: 22,
              letterSpacing: 10,
              color: COLORS.royalPurple,
              borderWidth: 1.6,
              borderColor: error ? '#c0392b' : focus ? COLORS.richGold : `${COLORS.richGold}59`,
              borderRadius: 14,
              paddingVertical: 14,
              paddingHorizontal: 12,
            }}
          />
          {error ? <Txt style={{ color: '#c0392b', fontSize: 12, marginTop: 6 }}>{error}</Txt> : null}
          <View style={{ height: 22 }} />
          <SatinButterflyButton label={t('otpVerifyButton')} loading={loading} onPress={handleVerify} />
        </View>
      </View>
    </View>
  );
}
