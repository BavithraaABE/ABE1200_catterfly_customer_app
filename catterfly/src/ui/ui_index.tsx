// CHANGE: Txt and Field now auto-translate English text to Tamil (uses contexts/phrasesTa.ts), so every screen follows the Settings language.
import React, { forwardRef, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import MaskedView from '@react-native-masked-view/masked-view';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { C, GOLD_GRADIENT, fontFor, grad, gld, ink, rgba, roy, shadow } from '../theme';
import { hasTamilScript, useTx } from '../contexts/LanguageContext';

/* ------------------------------------------------------------------ */
/* Text                                                                */
/* ------------------------------------------------------------------ */

/**
 * Text with the brand fonts. `display` = Playfair Display (the web's `font-display`).
 * CHANGED: when the app language is Tamil, any English text passed in is translated
 * automatically (see contexts/phrasesTa.ts), and Tamil text uses the system font so
 * it renders with proper weight and is not clipped.
 */
export function Txt({
  display,
  mono,
  style,
  children,
  ...rest
}: TextProps & { display?: boolean; mono?: boolean }) {
  const { language, tx } = useTx();
  const flat = (StyleSheet.flatten(style) ?? {}) as TextStyle;
  const { fontWeight, ...restStyle } = flat;
  const tamilStyle: TextStyle = restStyle;

  let content: ReactNode = children;
  let tamil = false;
  if (language === 'ta') {
    if (typeof children === 'string') {
      content = tx(children);
      tamil = hasTamilScript(content as string);
    } else if (Array.isArray(children)) {
      content = React.Children.map(children, (c) => {
        if (typeof c !== 'string') return c;
        const out = tx(c);
        if (hasTamilScript(out)) tamil = true;
        return out;
      });
    }
  }

  // letter-spacing pulls Tamil letters apart (broken conjuncts), so drop it for Tamil text
  if (tamil) delete tamilStyle.letterSpacing;
  const baseSize = typeof restStyle.fontSize === 'number' ? restStyle.fontSize : 14;
  const family = mono ? Platform.select({ ios: 'Menlo', default: 'monospace' }) : fontFor(fontWeight, !!display);
  const base: TextStyle = tamil && !mono
    ? { color: C.royalDark, fontSize: 14, fontWeight: fontWeight ?? '400', lineHeight: Math.round(baseSize * 1.5) }
    : { color: C.royalDark, fontFamily: family, fontSize: 14 };
  return (
    <Text {...rest} style={[base, restStyle]}>
      {content}
    </Text>
  );
}

/* ------------------------------------------------------------------ */
/* Animation helpers                                                   */
/* ------------------------------------------------------------------ */

/** Looping 0..1 value. `reverse` makes it ping-pong (0→1→0) over `duration`. */
export function useLoop(duration: number, opts: { delay?: number; reverse?: boolean } = {}) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const seq = opts.reverse
      ? Animated.sequence([
          Animated.timing(v, { toValue: 1, duration: duration / 2, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          Animated.timing(v, { toValue: 0, duration: duration / 2, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        ])
      : Animated.timing(v, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: true });
    const loop = Animated.loop(seq);
    const t = setTimeout(() => loop.start(), opts.delay ?? 0);
    return () => {
      clearTimeout(t);
      loop.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return v;
}

/** One-shot fade + rise-in (the web's `.fade-up` / `.rise-in`). */
export function FadeUp({
  delay = 0,
  duration = 500,
  distance = 10,
  style,
  children,
}: {
  delay?: number;
  duration?: number;
  distance?: number;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [v, delay, duration]);
  return (
    <Animated.View
      style={[{ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] }) }] }, style]}
    >
      {children}
    </Animated.View>
  );
}

/** Twinkling decoration (opacity + scale + optional rotation). */
export function Twinkle({
  duration = 2600,
  delay = 0,
  min = 0.15,
  style,
  children,
}: {
  duration?: number;
  delay?: number;
  min?: number;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}) {
  const v = useLoop(duration, { delay, reverse: true });
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        style,
        {
          opacity: v.interpolate({ inputRange: [0, 1], outputRange: [min, 1] }),
          transform: [
            { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.65, 1.15] }) },
            { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '20deg'] }) },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/** Butterfly-style wing flap: squashes the child horizontally back and forth. */
export function Flap({ duration = 600, min = 0.55, children, style }: { duration?: number; min?: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const v = useLoop(duration, { reverse: true });
  return (
    <Animated.View style={[style, { transform: [{ scaleX: v.interpolate({ inputRange: [0, 1], outputRange: [1, min] }) }] }]}>
      {children}
    </Animated.View>
  );
}

/** Slow drifting path (the web's flyDrift / flutter-path keyframes). */
export function Drift({
  duration = 9000,
  delay = 0,
  path,
  style,
  children,
}: {
  duration?: number;
  delay?: number;
  /** keyframes as [x, y, rotateDeg] — first and last should match so it loops seamlessly. */
  path: [number, number, number][];
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}) {
  const v = useLoop(duration, { delay });
  const input = path.map((_, i) => i / (path.length - 1));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        style,
        {
          transform: [
            { translateX: v.interpolate({ inputRange: input, outputRange: path.map((p) => p[0]) }) },
            { translateY: v.interpolate({ inputRange: input, outputRange: path.map((p) => p[1]) }) },
            { rotate: v.interpolate({ inputRange: input, outputRange: path.map((p) => `${p[2]}deg`) }) },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

export function Spinner({
  size = 20,
  color = '#fff',
  track = 'rgba(255,255,255,0.35)',
  width = 2.2,
}: {
  size?: number;
  color?: string;
  track?: string;
  width?: number;
}) {
  const v = useLoop(800);
  return (
    <Animated.View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: width,
        borderColor: track,
        borderTopColor: color,
        transform: [{ rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }],
      }}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Surface effects: sheen, glow, silk, gold foil                       */
/* ------------------------------------------------------------------ */

/** Satin sheen sweep (the web's `.satin-sheen`). Put inside an overflow-hidden parent. */
export function Sheen({ period = 3600, delay = 1000, opacity = 0.32 }: { period?: number; delay?: number; opacity?: number }) {
  const [w, setW] = useState(0);
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: period * 0.55, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true }),
        Animated.delay(period * 0.45),
      ]),
    );
    const t = setTimeout(() => loop.start(), delay);
    return () => {
      clearTimeout(t);
      loop.stop();
    };
  }, [v, period, delay]);
  const bandW = Math.max(40, w * 0.4);
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      <Animated.View
        style={{
          position: 'absolute',
          top: '-60%',
          height: '220%',
          width: bandW,
          transform: [
            { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [-bandW * 1.4, w + bandW * 0.6] }) },
            { rotate: '8deg' },
          ],
        }}
      >
        <LinearGradient
          colors={['transparent', `rgba(255,255,255,${opacity})`, 'transparent']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  );
}

/** Soft radial glow (stands in for the web's blurred circles / radial-gradient blobs). */
export function Glow({
  color,
  opacity = 0.2,
  size = 160,
  style,
}: {
  color: string;
  opacity?: number;
  size?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const id = 'glow' + useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size }, style]}>
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity={opacity} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width={size} height={size} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/** Royal silk ground (the web's `.silk-royal`). Children render above the texture. */
export function Silk({
  style,
  children,
  sheen = false,
}: {
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
  sheen?: boolean;
}) {
  return (
    <View style={[{ backgroundColor: C.royal, overflow: 'hidden' }, style]}>
      <LinearGradient colors={[C.royal, C.royalDark, C.royal]} locations={[0, 0.55, 1]} {...grad(160)} style={StyleSheet.absoluteFill} />
      <Glow color={C.gold} opacity={0.2} size={380} style={{ top: -170, left: -130 }} />
      <LinearGradient
        pointerEvents="none"
        colors={['transparent', 'rgba(255,255,255,0.06)', 'transparent']}
        locations={[0.2, 0.45, 0.7]}
        {...grad(120)}
        style={StyleSheet.absoluteFill}
      />
      {sheen && <Sheen />}
      {children}
    </View>
  );
}

/** Gold foil text (the web's `.gold-foil`). */
export function GoldText({
  children,
  style,
  display,
  colors = [C.goldDark, C.goldLight, '#fff6df', C.goldLight, C.goldDark],
  numberOfLines,
}: {
  children: ReactNode;
  style?: StyleProp<TextStyle>;
  display?: boolean;
  colors?: string[];
  numberOfLines?: number;
}) {
  return (
    <MaskedView
      style={{ alignSelf: 'flex-start', flexShrink: 1 }}
      maskElement={
        <Txt display={display} style={[style, { color: '#000' }]} numberOfLines={numberOfLines}>
          {children}
        </Txt>
      }
    >
      <LinearGradient colors={colors as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
        <Txt display={display} style={[style, { opacity: 0 }]} numberOfLines={numberOfLines}>
          {children}
        </Txt>
      </LinearGradient>
    </MaskedView>
  );
}

/** Horizontal gradient hairline (bg-gradient-to-r from-transparent … ). */
export function Hairline({ colors, style }: { colors: string[]; style?: StyleProp<ViewStyle> }) {
  return (
    <LinearGradient colors={colors as [string, string, ...string[]]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={[{ height: 1 }, style]} />
  );
}

/* ------------------------------------------------------------------ */
/* Buttons & cards                                                     */
/* ------------------------------------------------------------------ */

interface ButtonProps {
  variant?: 'gold' | 'outline' | 'ghost';
  fullWidth?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** text colour override (e.g. destructive outline buttons) */
  color?: string;
  borderColor?: string;
  shimmer?: boolean;
}

export function Button({ variant = 'gold', fullWidth, disabled, onPress, children, style, color, borderColor }: ButtonProps) {
  const textColor = color ?? (variant === 'gold' ? C.royalDark : C.royal);
  const content = React.Children.map(children, (c) =>
    typeof c === 'string' || typeof c === 'number' ? (
      <Txt style={{ color: textColor, fontSize: 15, fontWeight: variant === 'gold' ? '600' : '500', letterSpacing: 0.3 }}>{c}</Txt>
    ) : (
      c
    ),
  );
  const inner = (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, paddingHorizontal: 24 }}>
      {content}
    </View>
  );
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        { borderRadius: 999, opacity: disabled ? 0.5 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
        fullWidth && { alignSelf: 'stretch' },
        variant === 'gold' && shadow(8, C.gold, 0.55),
        style,
      ]}
    >
      {variant === 'gold' ? (
        <View style={{ borderRadius: 999, overflow: 'hidden' }}>
          <LinearGradient colors={GOLD_GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} locations={[0, 0.55, 1]}>
            {inner}
          </LinearGradient>
          <Sheen />
        </View>
      ) : (
        <View
          style={{
            borderRadius: 999,
            backgroundColor: variant === 'outline' ? '#fff' : 'transparent',
            borderWidth: variant === 'outline' ? 1 : 0,
            borderColor: borderColor ?? roy(0.25),
          }}
        >
          {inner}
        </View>
      )}
    </Pressable>
  );
}

export function Card({
  children,
  style,
  onPress,
  padded = true,
}: {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  padded?: boolean;
}) {
  const base: ViewStyle = {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: gld(0.35),
    borderRadius: 20,
    padding: padded ? 16 : 0,
    ...shadow(6, C.royal, 0.16),
  };
  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [base, pressed && { transform: [{ scale: 0.99 }] }, style]}>
        {children}
      </Pressable>
    );
  }
  return <View style={[base, style]}>{children}</View>;
}

export function Badge({ children, tone = 'gold' }: { children: ReactNode; tone?: 'gold' | 'blush' | 'royal' }) {
  const tones = {
    gold: { bg: gld(0.15), fg: C.goldDark, bd: gld(0.4) },
    blush: { bg: rgba(C.blush, 0.1), fg: C.blush, bd: rgba(C.blush, 0.3) },
    royal: { bg: roy(0.1), fg: C.royal, bd: roy(0.25) },
  }[tone];
  return (
    <View
      style={{
        alignSelf: 'flex-start',
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 999,
        borderWidth: 1,
        paddingHorizontal: 10,
        paddingVertical: 4,
        backgroundColor: tones.bg,
        borderColor: tones.bd,
      }}
    >
      <Txt style={{ fontSize: 11, fontWeight: '500', color: tones.fg }}>{children}</Txt>
    </View>
  );
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
      <Txt display style={{ fontSize: 18, fontWeight: '600' }}>{title}</Txt>
      {action ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Txt style={{ fontSize: 12, fontWeight: '500', color: C.goldDark }}>{action}</Txt>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Round icon-holder used all over the web app (w-9 h-9 rounded-full bg-gold/12 …). */
export function IconCircle({
  size = 36,
  bg = gld(0.12),
  children,
  style,
}: {
  size?: number;
  bg?: string;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }, style]}>
      {children}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Inputs, toggle, sheet                                               */
/* ------------------------------------------------------------------ */

export const Field = forwardRef<
  TextInput,
  TextInputProps & { invalid?: boolean; focusColor?: string; boxStyle?: StyleProp<ViewStyle>; radius?: number }
>(function Field({ invalid, focusColor = C.gold, boxStyle, radius = 12, style, onFocus, onBlur, ...rest }, ref) {
  const [focused, setFocused] = useState(false);
  const { tx } = useTx();
  return (
    <TextInput
      ref={ref}
      placeholderTextColor={ink(0.35)}
      {...rest}
      placeholder={typeof rest.placeholder === 'string' ? tx(rest.placeholder) : rest.placeholder}
      onFocus={(e) => {
        setFocused(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        setFocused(false);
        onBlur?.(e);
      }}
      style={[
        {
          borderWidth: 1,
          borderColor: invalid ? '#fca5a5' : focused ? focusColor : roy(0.12),
          borderRadius: radius,
          paddingHorizontal: 16,
          paddingVertical: 12,
          fontFamily: fontFor(400, false),
          fontSize: 14,
          color: C.royalDark,
          backgroundColor: '#fff',
        },
        rest.multiline && { textAlignVertical: 'top' },
        style,
      ]}
    />
  );
});

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: () => void; label?: string }) {
  return (
    <Pressable
      onPress={onChange}
      accessibilityRole="switch"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
      style={{ width: 44, height: 24, borderRadius: 12, backgroundColor: checked ? C.goldDark : ink(0.15), justifyContent: 'center' }}
    >
      <View
        style={{
          position: 'absolute',
          top: 2,
          left: checked ? 22 : 2,
          width: 20,
          height: 20,
          borderRadius: 10,
          backgroundColor: '#fff',
          ...shadow(2, '#000', 0.2),
        }}
      />
    </Pressable>
  );
}

/** Bottom sheet (the web's fixed inset-0 backdrop + rounded-t-3xl panel). */
export function Sheet({
  visible,
  onClose,
  children,
  maxHeight = 0.85,
  scroll = true,
  padded = true,
}: {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  maxHeight?: number;
  scroll?: boolean;
  padded?: boolean;
}) {
  const { height } = useWindowDimensions();
  const body = scroll ? (
    <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={padded ? { padding: 20, paddingBottom: 28 } : undefined}>
      {children}
    </ScrollView>
  ) : (
    <View style={padded ? { padding: 20, paddingBottom: 28 } : undefined}>{children}</View>
  );
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Pressable style={{ flex: 1, backgroundColor: ink(0.45), justifyContent: 'flex-end' }} onPress={onClose}>
          <Pressable
            onPress={() => {}}
            style={{ backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: height * maxHeight, overflow: 'hidden' }}
          >
            {body}
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Layout helpers                                                      */
/* ------------------------------------------------------------------ */

/** N-column grid with gutters (Tailwind `grid grid-cols-N gap-X`). */
export function Grid({
  cols = 2,
  gap = 12,
  children,
  style,
}: {
  cols?: number;
  gap?: number;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const items = React.Children.toArray(children);
  return (
    <View style={[{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -gap / 2 }, style]}>
      {items.map((c, i) => (
        <View key={i} style={{ width: `${100 / cols}%`, paddingHorizontal: gap / 2, marginBottom: gap }}>
          {c}
        </View>
      ))}
    </View>
  );
}

/** Dashed / solid divider with an optional diamond (used in a few ornamental headers). */
export function Diamond({ size = 6, color = C.gold, style }: { size?: number; color?: string; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ width: size, height: size, backgroundColor: color, transform: [{ rotate: '45deg' }] }, style]} />;
}