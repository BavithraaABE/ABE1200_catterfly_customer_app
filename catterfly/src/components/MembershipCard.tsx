// LOCATION: src/components/MembershipCard.tsx   (NEW FILE)
// The CATTERFLY Membership card — one card, three coordinated visual identities (all from the brand palette):
//   COCOON  · warm ivory + blush + dusty rose   → soft, gentle: the beginning of transformation
//   BLOOM   · deep plum + dusty rose + gold hairline → growing, confident
//   ELYSIAN · midnight plum + antique-gold foil  → premium, elegant, exclusive
// Used on the Profile screen (compact, with benefits) and the Membership dashboard (full).
import React from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Award } from 'lucide-react-native';
import { RoyalButterfly } from './decor';
import { Sheen, Txt } from '../ui';
import { C, shadow } from '../theme';
import type { Tier } from '../lib/membership';

const DUSTY_ROSE = '#c48b9f';

interface Skin {
  colors: [string, string, string];
  border: string;
  text: string;
  sub: string;
  accent: string;
  track: string;
  fill: [string, string];
  chipBg: string;
  essence: string;
  sheen: boolean;
}

const SKINS: Record<Tier['id'], Skin> = {
  cocoon: {
    colors: ['#fdf6ec', '#f6dfe4', '#e9bfcb'],
    border: 'rgba(196,139,159,0.55)',
    text: C.royalDark,
    sub: 'rgba(38,5,48,0.6)',
    accent: C.blush,
    track: 'rgba(184,87,122,0.18)',
    fill: [DUSTY_ROSE, C.blush],
    chipBg: 'rgba(184,87,122,0.12)',
    essence: 'The beginning of your transformation',
    sheen: false,
  },
  bloom: {
    colors: ['#5a1868', '#3b0a45', '#4a1456'],
    border: 'rgba(196,139,159,0.7)',
    text: '#fdf6ec',
    sub: 'rgba(253,246,236,0.68)',
    accent: DUSTY_ROSE,
    track: 'rgba(253,246,236,0.18)',
    fill: [DUSTY_ROSE, C.goldLight],
    chipBg: 'rgba(255,255,255,0.12)',
    essence: 'Growing in style and confidence',
    sheen: false,
  },
  elysian: {
    colors: ['#14031a', '#260530', '#3b0a45'],
    border: C.gold,
    text: C.goldLight,
    sub: 'rgba(233,201,141,0.72)',
    accent: C.gold,
    track: 'rgba(233,201,141,0.2)',
    fill: [C.goldLight, C.goldDark],
    chipBg: 'rgba(233,201,141,0.14)',
    essence: 'Elegance, elevated — by invitation of your journey',
    sheen: true,
  },
};

export function MembershipCard({
  tier,
  tierIndex,
  name,
  customerId,
  points,
  pointsWorth,
  nextTier,
  progress,
  benefits,
  maxBenefits = 3,
}: {
  tier: Tier;
  tierIndex: number;
  name: string;
  customerId?: string;
  points: number;
  pointsWorth: string;
  nextTier: Tier | null;
  /** 0‒1 progress to the next level */
  progress: number;
  /** show a short benefits list (Profile) */
  benefits?: string[];
  maxBenefits?: number;
}) {
  const s = SKINS[tier.id];
  const isTop = !nextTier;
  const pct = Math.round(progress * 100);

  return (
    <View style={[{ borderRadius: 24, overflow: 'hidden', borderWidth: tier.id === 'elysian' ? 1.5 : 1, borderColor: s.border }, shadow(10, tier.accent, 0.35)]}>
      <LinearGradient colors={s.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: 20 }}>
        {s.sheen && <Sheen />}

        {/* decorative butterflies — more, and larger, the further along the journey */}
        <View style={{ position: 'absolute', right: 14, top: 12, opacity: tier.id === 'cocoon' ? 0.55 : 0.9 }}>
          <RoyalButterfly size={46 + tierIndex * 14} tone={tier.tone} />
        </View>
        {tierIndex >= 1 && (
          <View style={{ position: 'absolute', right: 78 + tierIndex * 10, top: 54, opacity: 0.45 }}>
            <RoyalButterfly size={20} tone={tier.tone} />
          </View>
        )}

        <Txt style={{ fontSize: 9, letterSpacing: 2, textTransform: 'uppercase', color: s.sub }}>CATTERFLY · The Butterfly Journey</Txt>

        {/* level name */}
        <View style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 999, backgroundColor: s.chipBg, paddingHorizontal: 10, paddingVertical: 4 }}>
            <Award size={11} color={s.accent} />
            <Txt style={{ fontSize: 9, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase', color: s.accent }}>{tier.stageLabel} · Your level</Txt>
          </View>
        </View>
        <Txt display style={{ fontSize: 32, fontWeight: '700', letterSpacing: 3, color: s.text, marginTop: 6 }}>{tier.name.toUpperCase()}</Txt>
        <Txt style={{ fontSize: 12, letterSpacing: 1.6, textTransform: 'uppercase', color: s.accent, fontWeight: '600' }}>{tier.tagWord}</Txt>
        <Txt style={{ fontSize: 11, color: s.sub, marginTop: 6, fontStyle: 'italic' }}>{s.essence}</Txt>

        {/* member */}
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 18, gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Txt display numberOfLines={1} style={{ fontSize: 15, fontWeight: '600', color: s.text }}>{name || 'Catterfly member'}</Txt>
            {!!customerId && <Txt style={{ fontSize: 10, letterSpacing: 0.8, color: s.sub, marginTop: 2 }}>ID · {customerId}</Txt>}
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Txt style={{ fontSize: 9, letterSpacing: 1.2, textTransform: 'uppercase', color: s.sub }}>Reward points</Txt>
            <Txt display style={{ fontSize: 22, fontWeight: '700', color: s.text }}>{points.toLocaleString('en-IN')}</Txt>
            <Txt style={{ fontSize: 10, color: s.sub }}>Worth {pointsWorth}</Txt>
          </View>
        </View>

        {/* progress to next level */}
        <View style={{ marginTop: 16 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
            <Txt style={{ fontSize: 10, color: s.sub }}>{isTop ? 'Highest level reached' : `Next: ${nextTier!.name.toUpperCase()} · ${nextTier!.tagWord}`}</Txt>
            <Txt style={{ fontSize: 10, fontWeight: '700', color: s.text }}>{isTop ? '100%' : `${pct}%`}</Txt>
          </View>
          <View style={{ height: 7, borderRadius: 4, backgroundColor: s.track, overflow: 'hidden' }}>
            <LinearGradient colors={s.fill} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ width: `${isTop ? 100 : Math.max(4, pct)}%`, height: '100%', borderRadius: 4 }} />
          </View>
        </View>

        {!!benefits?.length && (
          <View style={{ marginTop: 16, paddingTop: 12, borderTopWidth: 1, borderTopColor: s.track, gap: 6 }}>
            {benefits.slice(0, maxBenefits).map((b) => (
              <View key={b} style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
                <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: s.accent, marginTop: 6 }} />
                <Txt style={{ flex: 1, fontSize: 11, lineHeight: 16, color: s.sub }}>{b}</Txt>
              </View>
            ))}
          </View>
        )}
      </LinearGradient>
    </View>
  );
}
