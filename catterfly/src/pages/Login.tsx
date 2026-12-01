// LOCATION: src/pages/Login.tsx   (REPLACE the existing file)
// CHANGE: optional "Referral code" field (pre-filled when the app was opened from an invite link). The code is captured here and
//         linked to the referrer once login succeeds — it never gives a reward by itself.
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { KeyboardAvoidingView, ScrollView } from 'react-native';
import { Check } from 'lucide-react-native';
import { Button, Diamond as Dot, Drift, FadeUp, Flap, Glow, GoldText, Hairline, Silk, Twinkle, Txt, useLoop } from '../ui';
import { Logo } from '../components/layout';
import { FlutterButterfly, GemDiamond, GoldFlourish, TinyButterfly } from '../components/decor';
import { Animated } from 'react-native';
import { useNavigate } from '../nav/router';
import { useAuth } from '../contexts/AuthContext';
import { useReferral } from '../contexts/ReferralContext';
import { parseReferralCode } from '../lib/referral';
import { LANGUAGES, useLanguage } from '../contexts/LanguageContext';
import { C, fontFor, shadow } from '../theme';

const RICH_GOLD = '#D4AF37';
const RICH_GOLD_LIGHT = '#F0D98C';
const gold = (a: number) => `rgba(212,175,55,${a})`;

/** Input row: circular badge + text field + validity tick, with the gold focus ring. */
function InputRow({
  badge,
  valid,
  ...input
}: {
  badge: string;
  valid: boolean;
  value: string;
  onChangeText: (v: string) => void;
  placeholder: string;
  keyboardType?: 'default' | 'number-pad';
  autoCapitalize?: 'words' | 'none' | 'characters';
}) {
  const [focus, setFocus] = useState(false);
  const ref = useRef<React.ComponentRef<typeof TextInput>>(null);
  return (
    <Pressable
      onPress={() => ref.current?.focus()}
      style={[
        { flexDirection: 'row', alignItems: 'center', borderRadius: 16, borderWidth: 1, borderColor: focus ? RICH_GOLD : '#e5e7eb', backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 12, gap: 12 },
        focus && shadow(5, RICH_GOLD, 0.3),
      ]}
    >
      <View style={{ minWidth: 32, height: 32, paddingHorizontal: badge.length > 2 ? 6 : 0, borderRadius: 16, backgroundColor: focus ? gold(0.15) : 'rgba(59,10,69,0.06)', alignItems: 'center', justifyContent: 'center' }}>
        <Txt style={{ fontSize: badge.length > 2 ? 13 : 15, fontWeight: '600', color: 'rgba(38,5,48,0.65)' }}>{badge}</Txt>
      </View>
      <TextInput
        ref={ref}
        {...input}
        autoCorrect={false}
        autoComplete="off"
        importantForAutofill="no"
        showSoftInputOnFocus
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        placeholderTextColor="#9ca3af"
        style={{ flex: 1, fontFamily: fontFor(600, false), fontSize: 15, color: C.royalDark, padding: 0 }}
      />
      {valid && <Check size={16} color="#059669" strokeWidth={3} />}
    </Pressable>
  );
}

function Rise({ delay, children, style }: { delay: number; children: React.ReactNode; style?: any }) {
  return (
    <FadeUp delay={delay} duration={550} distance={14} style={style}>
      {children}
    </FadeUp>
  );
}

function Diamond({ color, size, delay = 0, style }: { color: string; size: number; delay?: number; style: any }) {
  return (
    <Twinkle duration={3200} delay={delay} min={0.25} style={[{ position: 'absolute' }, style]}>
      <GemDiamond color={color} size={size} />
    </Twinkle>
  );
}

/** Pill toggle (English | தமிழ்) shown at the bottom of the login sheet. Choice is persisted by LanguageProvider. */
function LanguageToggle() {
  const { language, setLanguage } = useLanguage();
  return (
    <View
      style={{
        alignSelf: 'center',
        flexDirection: 'row',
        padding: 3,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: gold(0.55),
        backgroundColor: 'rgba(38,5,48,0.06)',
      }}
    >
      {LANGUAGES.map(({ code, nativeLabel }) => {
        const active = language === code;
        return (
          <Pressable
            key={code}
            onPress={() => setLanguage(code)}
            accessibilityRole="button"
            accessibilityLabel={nativeLabel}
            accessibilityState={{ selected: active }}
            hitSlop={6}
            style={{ paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999, backgroundColor: active ? RICH_GOLD : 'transparent' }}
          >
            <Txt style={{ fontSize: 13, fontWeight: '700', color: active ? C.royalDark : C.royal }}>{nativeLabel}</Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Tiny butterfly that orbits the tagline. */
function OrbitButterfly() {
  const v = useLoop(7000);
  const kf = [0, 0.2, 0.4, 0.6, 0.8, 1];
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        transform: [
          { translateX: v.interpolate({ inputRange: kf, outputRange: [-58, -10, 50, 90, 30, -58] }) },
          { translateY: v.interpolate({ inputRange: kf, outputRange: [2, -14, -4, 6, 14, 2] }) },
          { rotate: v.interpolate({ inputRange: kf, outputRange: ['-8deg', '4deg', '10deg', '-6deg', '-10deg', '-8deg'] }) },
        ],
      }}
    >
      <Flap duration={450} min={0.5}>
        <TinyButterfly width={24} />
      </Flap>
    </Animated.View>
  );
}

export default function Login() {
  const navigate = useNavigate();
  const { sendOtp, loginWithGoogle } = useAuth();
  const { t } = useLanguage();
  const { height } = useWindowDimensions();
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { pendingCode, setPendingCode } = useReferral();
  const [refCode, setRefCode] = useState('');

  // opened from an invite link -> show the code that came with it
  useEffect(() => {
    if (pendingCode) setRefCode((cur) => cur || pendingCode);
  }, [pendingCode]);

  const refTyped = refCode.trim().length > 0;
  const refValid = !!parseReferralCode(refCode);

  /** Keeps a valid code for linking after login (or forgets a cleared one). Returns false when the typed code is malformed. */
  const captureReferral = () => {
    if (!refTyped) {
      setPendingCode(null);
      return true;
    }
    if (!refValid) {
      setError('That referral code is not valid. Please check it, or clear the field to continue without one.');
      return false;
    }
    setPendingCode(refCode);
    return true;
  };

  const nameValid = name.trim().length > 0;
  const mobileValid = mobile.length === 10;

  const continueWithOtp = async () => {
    if (!nameValid) return setError(t('loginErrorName'));
    if (!mobileValid) return setError(t('loginErrorMobile'));
    setError(null);
    if (!captureReferral()) return;
    setLoading(true);
    await sendOtp(mobile, name);
    setLoading(false);
    navigate('/otp-verify');
  };

  const continueWithGoogle = async () => {
    if (!nameValid) return setError(t('loginErrorName'));
    setError(null);
    if (!captureReferral()) return;
    setGoogleLoading(true);
    await loginWithGoogle(name);
    setGoogleLoading(false);
    navigate('/home', { reset: true });
  };

  const heroH = Math.max(320, height * 0.42);

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.royal }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <StatusBar style="light" />
      <ScrollView keyboardShouldPersistTaps="handled" bounces={false} contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false}>
        {/* ---------- Hero ---------- */}
        <Silk style={{ height: heroH }}>
          <Glow color="#ffffff" opacity={0.1} size={260} style={{ top: -80, right: -70 }} />
          <Glow color={C.blush} opacity={0.2} size={300} style={{ bottom: -130, left: -110 }} />
          <Glow color={RICH_GOLD} opacity={0.28} size={120} style={{ top: 50, left: -40 }} />

          <Drift duration={9000} path={[[0, 0, -4], [40, -30, 6], [10, -60, -3], [-30, -25, 5], [0, 0, -4]]} style={{ position: 'absolute', top: '18%', left: '14%' }}>
            <Flap duration={600}><FlutterButterfly width={36} /></Flap>
          </Drift>
          <Drift duration={11000} path={[[0, 0, 3], [-35, 20, -6], [-10, 45, 4], [0, 0, 3]]} style={{ position: 'absolute', top: '60%', right: '12%' }}>
            <Flap duration={600}><FlutterButterfly width={28} /></Flap>
          </Drift>

          <Diamond color="#F1C40F" size={16} style={{ top: '10%', left: '8%' }} />
          <Diamond color="#C0392B" size={12} delay={800} style={{ top: '26%', right: '16%' }} />
          <Diamond color="#2E86C1" size={14} delay={1600} style={{ bottom: '18%', left: '20%' }} />
          <Diamond color="#1E824C" size={12} delay={2400} style={{ bottom: '12%', right: '24%' }} />
          <Diamond color="#F1C40F" size={12} delay={1200} style={{ top: '45%', right: '8%' }} />

          <FadeUp duration={700} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 24 }}>
            <View style={{ width: 168, height: 168, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ position: 'absolute', width: 168, height: 168, borderRadius: 84, borderWidth: 2, borderStyle: 'dashed', borderColor: gold(0.6) }} />
              <View style={{ position: 'absolute', width: 156, height: 156, borderRadius: 78, backgroundColor: 'rgba(255,255,255,0.06)', ...shadow(12, RICH_GOLD, 0.5) }} />
              <Logo size={112} />
            </View>
            <View style={{ alignItems: 'center' }}>
              <GoldText style={{ fontFamily: 'Tangerine_700Bold', fontSize: 76, lineHeight: 74, letterSpacing: 1 }} colors={['#FFE9A8', '#F1C40F', '#D4AF37']}>
                Catterfly
              </GoldText>
              <View style={{ marginTop: 4, alignItems: 'center', justifyContent: 'center' }}>
                <OrbitButterfly />
                <Txt style={{ fontSize: 12, fontWeight: '600', letterSpacing: 2.2, textTransform: 'uppercase', color: RICH_GOLD_LIGHT }}>{t('loginTagline')}</Txt>
              </View>
            </View>
          </FadeUp>

          {/* stitched-seam divider with scissors */}
          <View style={{ position: 'absolute', bottom: 8, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', zIndex: 10 }}>
            <View style={{ flex: 1, borderTopWidth: 2, borderStyle: 'dashed', borderColor: gold(0.5), marginHorizontal: 32 }} />
            <Txt style={{ color: RICH_GOLD_LIGHT, fontSize: 14 }}>✂</Txt>
            <View style={{ flex: 1, borderTopWidth: 2, borderStyle: 'dashed', borderColor: gold(0.5), marginHorizontal: 32 }} />
          </View>
        </Silk>

        {/* ---------- Welcome sheet ---------- */}
        <View
          style={[
            { flex: 1, marginTop: -24, borderTopLeftRadius: 32, borderTopRightRadius: 32, backgroundColor: '#FAF7F2', borderTopWidth: 1, borderColor: gold(0.5), overflow: 'hidden', paddingBottom: 32 },
            shadow(14, '#000', 0.2),
          ]}
        >
          <Glow color={RICH_GOLD} opacity={0.14} size={420} style={{ top: -210, left: '50%', marginLeft: -210 }} />
          <Diamond color={RICH_GOLD} size={12} delay={300} style={{ top: 16, left: 20 }} />
          <Diamond color="#8E2C6B" size={12} delay={1100} style={{ top: 16, right: 20 }} />

          <View style={{ paddingHorizontal: 24, paddingTop: 24, width: '100%', maxWidth: 420, alignSelf: 'center' }}>
            <View style={{ alignSelf: 'center', width: 44, height: 4, borderRadius: 2, backgroundColor: gold(0.35), marginBottom: 28 }} />

            <Rise delay={50}>
              <Txt style={{ fontSize: 28, fontWeight: '700', letterSpacing: -0.4 }}>{t('loginWelcome')}</Txt>
              <View style={{ marginTop: 6, opacity: 0.8 }}><GoldFlourish width={100} /></View>
              <Txt style={{ marginTop: 10, fontSize: 13, color: '#6b7280' }}>{t('loginSignInSubtitle')}</Txt>
            </Rise>

            <Rise delay={150} style={[{ marginTop: 28, borderRadius: 28, backgroundColor: 'rgba(255,255,255,0.7)', borderWidth: 1, borderColor: gold(0.2), padding: 16, gap: 14 }, shadow(5, '#702963', 0.1)]}>
              <InputRow badge="👤" valid={nameValid} value={name} onChangeText={setName} placeholder={t('loginNamePlaceholder')} autoCapitalize="words" />
              <InputRow badge="+91" valid={mobileValid} value={mobile} onChangeText={(v) => setMobile(v.replace(/\D/g, '').slice(0, 10))} placeholder={t('loginMobilePlaceholder')} keyboardType="number-pad" />
              <InputRow badge="🎁" valid={refTyped && refValid} value={refCode} onChangeText={(v) => setRefCode(v.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 14))} placeholder="Referral code (optional)" autoCapitalize="characters" />
              {error ? <Txt style={{ fontSize: 12, color: '#ef4444', paddingHorizontal: 4 }}>{error}</Txt> : null}
              <View style={{ paddingTop: 4 }}>
                <Button fullWidth disabled={loading || !nameValid || !mobileValid} onPress={continueWithOtp}>
                  {loading ? t('loginSendingOtp') : t('loginContinueOtp')}
                </Button>
              </View>
            </Rise>

            <Rise delay={250} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 28 }}>
              <Hairline colors={['transparent', gold(0.4)]} style={{ flex: 1 }} />
              <View style={{ opacity: 0.7 }}><GemDiamond color={RICH_GOLD} size={10} /></View>
              <Txt style={{ color: '#9ca3af', fontSize: 11, fontWeight: '500', letterSpacing: 0.6, textTransform: 'uppercase' }}>{t('loginOrContinueWith')}</Txt>
              <View style={{ opacity: 0.7 }}><GemDiamond color={RICH_GOLD} size={10} /></View>
              <Hairline colors={[gold(0.4), 'transparent']} style={{ flex: 1 }} />
            </Rise>

            <Rise delay={320}>
              <Pressable
                onPress={continueWithGoogle}
                disabled={googleLoading}
                style={({ pressed }) => [{ height: 56, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: gold(0.45), opacity: googleLoading ? 0.6 : 1, transform: [{ scale: pressed ? 0.99 : 1 }] }, shadow(4, '#000', 0.1)]}
              >
                <LinearGradient colors={['#ffffff', '#F6EFE2']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ ...StyleSheet.absoluteFill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                  {googleLoading ? (
                    <ActivityIndicator size="small" color={C.royal} />
                  ) : (
                    <>
                      <View style={[{ width: 24, height: 24, borderRadius: 12, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }, shadow(2, '#000', 0.15)]}>
                        <Txt style={{ fontSize: 13, fontWeight: '700', color: C.royal }}>G</Txt>
                      </View>
                      <Txt style={{ fontSize: 15, fontWeight: '700', color: C.royal }}>{t('loginContinueGoogle')}</Txt>
                    </>
                  )}
                </LinearGradient>
              </Pressable>
            </Rise>

            <Rise delay={400} style={{ marginTop: 28 }}>
              <Txt style={{ textAlign: 'center', fontSize: 11, lineHeight: 18, color: '#6b7280' }}>
                {t('loginTermsPrefix')} <Txt style={{ fontSize: 11, fontWeight: '700', color: C.royal }}>{t('loginTerms')}</Txt> &{' '}
                <Txt style={{ fontSize: 11, fontWeight: '700', color: C.royal }}>{t('loginPrivacyPolicy')}</Txt>
              </Txt>
            </Rise>

            <Rise delay={480} style={{ marginTop: 24 }}>
              <LanguageToggle />
            </Rise>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
void Dot;