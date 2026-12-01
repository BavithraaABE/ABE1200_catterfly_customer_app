// LOCATION: src/pages/Membership.tsx   (REPLACE the existing file)
// CHANGE: the top card is now the tier-specific MembershipCard (Cocoon / Bloom / Elysian each get their own identity);
//         redeemed vouchers show Used status and where to use them.
// CATTERFLY Membership Dashboard — "THE BUTTERFLY JOURNEY": COCOON (Discover) → BLOOM (Shine) → ELYSIAN (Elevate).
// Opens from Profile → CATTERFLY Membership. Needs: lib/membership.ts, lib/membershipRules.ts, contexts/RewardsContext.tsx
// (and RewardsProvider added to AppProviders.tsx).
import React, { useState } from 'react';
import { ArrowDown, ArrowUp, CalendarDays, Check, ChevronRight, Clock, Crown, Gift, History, Lock, Percent, ShieldCheck, ShoppingBag, Sparkles, Ticket, TrendingUp, UserPlus } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Alert, Pressable, ScrollView, View } from 'react-native';
import { Page } from '../components/layout';
import { RoyalButterfly } from '../components/decor';
import { MembershipCard } from '../components/MembershipCard'; // NEW
import { useRewards } from '../contexts/RewardsContext';
import { useUser } from '../contexts/UserContext';
import { useNavigate } from '../nav/router';
import {
  MEMBERSHIP_CONFIG as CFG,
  describeCriteria,
  formatDate,
  formatPoints,
  formatRupees,
  tierIndex,
  useMembership,
  type MembershipEvent,
  type RequirementRow,
  type Tier,
} from '../lib/membership';
import { TIER_IDS, type RewardItem } from '../lib/membershipRules';
import { C, gld, ink, roy, shadow } from '../theme';
import { Badge, Button, Card, GoldText, Sheen, Sheet, Silk, Txt } from '../ui';

/* ------------------------------------------------------------------ */
/* Small pieces                                                        */
/* ------------------------------------------------------------------ */

function SectionTitle({ icon: Icon, title, sub }: { icon: typeof Crown; title: string; sub?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 28, marginBottom: 12 }}>
      <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: gld(0.14), alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={15} color={C.goldDark} strokeWidth={1.6} />
      </View>
      <View style={{ flex: 1 }}>
        <Txt display style={{ fontSize: 17, fontWeight: '600' }}>{title}</Txt>
        {!!sub && <Txt style={{ fontSize: 11, color: ink(0.5), marginTop: 1 }}>{sub}</Txt>}
      </View>
    </View>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <View style={{ flex: 1, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(233,201,141,0.25)', paddingVertical: 10, paddingHorizontal: 12 }}>
      <Txt style={{ fontSize: 9, letterSpacing: 1.2, textTransform: 'uppercase', color: 'rgba(253,246,236,0.6)' }}>{label}</Txt>
      <Txt display style={{ fontSize: 18, fontWeight: '600', color: C.goldLight, marginTop: 2 }}>{value}</Txt>
      {!!sub && <Txt style={{ fontSize: 10, color: 'rgba(253,246,236,0.55)', marginTop: 1 }}>{sub}</Txt>}
    </View>
  );
}

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 3, gap: 12 }}>
      <Txt style={{ fontSize: 12, color: ink(0.55), flexShrink: 1 }}>{k}</Txt>
      <Txt style={{ fontSize: strong ? 14 : 12, fontWeight: strong ? '700' : '600', color: strong ? C.royal : C.royalDark, textAlign: 'right', flexShrink: 1 }}>{v}</Txt>
    </View>
  );
}

function PointTile({ icon: Icon, label, value, color, bg }: { icon: typeof Crown; label: string; value: number; color: string; bg: string }) {
  return (
    <View style={{ flex: 1, borderRadius: 14, backgroundColor: bg, padding: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
        <Icon size={11} color={color} />
        <Txt style={{ fontSize: 9, color: ink(0.5), textTransform: 'uppercase', letterSpacing: 0.8 }}>{label}</Txt>
      </View>
      <Txt display style={{ fontSize: 17, fontWeight: '700', color, marginTop: 3 }}>{formatPoints(value)}</Txt>
    </View>
  );
}

/** Circular level badge: tier-gradient ring around a deep-purple disc holding a butterfly (bigger butterfly = further along the journey). */
function MedalBadge({ tier, index, size = 64, locked = false, current = false }: { tier: Tier; index: number; size?: number; locked?: boolean; current?: boolean }) {
  const inner = size - 8;
  return (
    <View style={current ? shadow(8, tier.accent, 0.5) : undefined}>
      <LinearGradient
        colors={locked ? [gld(0.25), gld(0.12)] : tier.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}
      >
        <View style={{ width: inner, height: inner, borderRadius: inner / 2, backgroundColor: locked ? '#f6efe4' : C.royalDark, alignItems: 'center', justifyContent: 'center' }}>
          <RoyalButterfly size={Math.round(size * (0.34 + index * 0.08))} tone={tier.tone} opacity={locked ? 0.3 : 1} />
        </View>
      </LinearGradient>
      {locked && (
        <View style={{ position: 'absolute', right: -2, bottom: -2, width: 20, height: 20, borderRadius: 10, backgroundColor: '#fff', borderWidth: 1, borderColor: gld(0.4), alignItems: 'center', justifyContent: 'center' }}>
          <Lock size={10} color={C.goldDark} />
        </View>
      )}
    </View>
  );
}

/** The three levels laid out as a path; the gold line fills up to the customer's exact position. */
function JourneyTrack({ tiers, tierIdx, progress, describe }: { tiers: Tier[]; tierIdx: number; progress: number; describe: (t: Tier) => string }) {
  const n = tiers.length;
  const frac = tierIdx >= n - 1 ? 1 : (tierIdx + progress) / (n - 1);
  const MEDAL = 64;
  return (
    <View>
      <View style={{ position: 'absolute', top: 22 + MEDAL / 2 - 2, left: `${50 / n}%`, right: `${50 / n}%`, height: 4, borderRadius: 2, backgroundColor: gld(0.2), overflow: 'hidden' }}>
        <LinearGradient colors={[C.goldLight, C.gold, C.goldDark]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ width: `${Math.max(2, frac * 100)}%`, height: '100%' }} />
      </View>
      <View style={{ flexDirection: 'row' }}>
        {tiers.map((t, i) => {
          const reached = i <= tierIdx;
          const isCurrent = i === tierIdx;
          return (
            <View key={t.id} style={{ flex: 1, alignItems: 'center', paddingHorizontal: 2 }}>
              <View style={{ height: 22, justifyContent: 'center' }}>
                {isCurrent && (
                  <View style={{ borderRadius: 999, backgroundColor: C.royal, paddingHorizontal: 8, paddingVertical: 2 }}>
                    <Txt style={{ fontSize: 8, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase', color: C.goldLight }}>You are here</Txt>
                  </View>
                )}
              </View>
              <MedalBadge tier={t} index={i} size={MEDAL} locked={!reached} current={isCurrent} />
              <Txt style={{ fontSize: 11, fontWeight: '700', letterSpacing: 1.2, marginTop: 8, color: reached ? C.royalDark : ink(0.4) }}>{t.name.toUpperCase()}</Txt>
              <Txt style={{ fontSize: 11, marginTop: 1, color: reached ? C.goldDark : ink(0.35) }}>{t.tagWord}</Txt>
              <Txt style={{ fontSize: 9, marginTop: 3, color: ink(0.4), textAlign: 'center' }} numberOfLines={3}>{describe(t)}</Txt>
            </View>
          );
        })}
      </View>
    </View>
  );
}

/** One requirement with its own progress bar. */
function RequirementBar({ r }: { r: RequirementRow }) {
  return (
    <View style={{ marginTop: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
          <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: r.met ? C.goldDark : gld(0.14), alignItems: 'center', justifyContent: 'center' }}>
            {r.met ? <Check size={10} color="#fff" strokeWidth={3} /> : null}
          </View>
          <Txt style={{ fontSize: 12, fontWeight: '600', flexShrink: 1 }}>{r.label}</Txt>
        </View>
        <Txt style={{ fontSize: 12, color: r.met ? C.goldDark : ink(0.6), fontWeight: '600' }}>{r.haveText} / {r.needText}</Txt>
      </View>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: gld(0.18), overflow: 'hidden', marginTop: 6 }}>
        <LinearGradient colors={[C.goldLight, C.gold, C.goldDark]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ width: `${Math.max(r.ratio > 0 ? 4 : 0, r.ratio * 100)}%`, height: '100%', borderRadius: 3 }} />
      </View>
    </View>
  );
}

const EVENT_ICON = { welcome: Gift, order: ShoppingBag, campaign: Sparkles, referral: UserPlus, birthday: Gift, anniversary: Gift, level: Crown, redeem: ArrowDown, expire: Clock } as const;

function HistoryRow({ e, last }: { e: MembershipEvent; last: boolean }) {
  const Icon = EVENT_ICON[e.kind];
  const isLevel = e.kind === 'level';
  const out = e.points < 0;
  return (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <View style={{ alignItems: 'center' }}>
        <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: isLevel ? C.royal : out ? 'rgba(184,87,122,0.12)' : gld(0.16), alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={14} color={isLevel ? C.goldLight : out ? C.blush : C.goldDark} />
        </View>
        {!last && <View style={{ width: 1, flex: 1, backgroundColor: gld(0.3), marginVertical: 2 }} />}
      </View>
      <View style={{ flex: 1, paddingBottom: last ? 0 : 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Txt style={{ fontSize: 13, fontWeight: '600' }}>{e.title}</Txt>
            <Txt style={{ fontSize: 11, color: ink(0.55), marginTop: 1 }}>{e.detail}</Txt>
            {!!e.date && <Txt style={{ fontSize: 10, color: ink(0.4), marginTop: 2 }}>{formatDate(e.date)}</Txt>}
          </View>
          {e.points !== 0 && (
            <Txt style={{ fontSize: 13, fontWeight: '700', color: out ? C.blush : C.goldDark }}>
              {out ? '−' : '+'}{formatPoints(Math.abs(e.points))} pts
            </Txt>
          )}
        </View>
      </View>
    </View>
  );
}

type HistoryFilter = 'all' | 'earned' | 'redeemed' | 'expired';
const FILTERS: { id: HistoryFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'earned', label: 'Earned' },
  { id: 'redeemed', label: 'Redeemed' },
  { id: 'expired', label: 'Expired' },
];
const matchesFilter = (e: MembershipEvent, f: HistoryFilter) =>
  f === 'all' ? true : f === 'earned' ? e.points > 0 : f === 'redeemed' ? e.kind === 'redeem' : e.kind === 'expire';

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function Membership() {
  const navigate = useNavigate();
  const { user } = useUser();
  const m = useMembership();
  const { redemptions, redeem } = useRewards();
  const rules = m.rules;

  const [viewId, setViewId] = useState<Tier['id']>(m.tier.id);
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [showAll, setShowAll] = useState(false);
  const [redeemOpen, setRedeemOpen] = useState(false);
  const [redeemMsg, setRedeemMsg] = useState('');
  const [justRedeemed, setJustRedeemed] = useState<(typeof redemptions)[number] | null>(null);

  const viewTier = m.tiers.find((t) => t.id === viewId) ?? m.tier;
  const viewIdx = tierIndex(viewTier.id);
  const unlocked = viewIdx <= m.tierIdx;

  const filtered = m.history.filter((e) => matchesFilter(e, filter));
  const shownHistory = showAll ? filtered : filtered.slice(0, 6);
  const rate = String(Math.round(m.pointsRate * 100) / 100);
  const describe = (t: Tier) => describeCriteria(t, rules);

  const askRedeem = (reward: RewardItem) => {
    Alert.alert('Redeem points?', `${reward.title} for ${formatPoints(reward.pointsCost)} points.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Redeem',
        onPress: () => {
          const res = redeem(reward, { balance: m.pointsBalance, tierId: m.tier.id });
          if (res.ok) {
            setRedeemMsg('');
            setJustRedeemed(res.record);
          } else setRedeemMsg(res.message);
        },
      },
    ]);
  };

  const closeRedeem = () => {
    setRedeemOpen(false);
    setJustRedeemed(null);
    setRedeemMsg('');
  };

  const downgradeText =
    rules.downgrade.policy === 'never'
      ? 'Once you earn a level you keep it — it is never lowered.'
      : rules.downgrade.policy === 'immediate'
        ? `Your level always follows your activity in the last ${rules.eligibility.windowMonths} months.`
        : `A level stays valid for ${rules.validity.validityMonths} months. If you no longer qualify when it ends (after a ${rules.downgrade.graceDays}-day grace period), you move to the level your recent activity supports.`;

  return (
    <Page title="Membership Dashboard" contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 40 }}>
      {/* ------------------------------------------------ Customer, level, badge & points (tier-specific card) */}
      <MembershipCard
        tier={m.tier}
        tierIndex={m.tierIdx}
        name={user?.name ?? ''}
        customerId={user?.customerId}
        points={m.pointsBalance}
        pointsWorth={formatRupees(m.pointsValue)}
        nextTier={m.nextTier}
        progress={m.progress}
      />
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
        <View style={{ flex: 1, borderRadius: 14, backgroundColor: gld(0.1), padding: 12 }}>
          <Txt style={{ fontSize: 9, letterSpacing: 1.2, textTransform: 'uppercase', color: ink(0.5) }}>Qualifying purchases</Txt>
          <Txt display style={{ fontSize: 17, fontWeight: '700', color: C.royal, marginTop: 2 }}>{formatRupees(m.qualifyingSpend)}</Txt>
          <Txt style={{ fontSize: 10, color: ink(0.45) }}>Last {rules.eligibility.windowMonths} months</Txt>
        </View>
        <View style={{ flex: 1, borderRadius: 14, backgroundColor: gld(0.1), padding: 12 }}>
          <Txt style={{ fontSize: 9, letterSpacing: 1.2, textTransform: 'uppercase', color: ink(0.5) }}>Member discount</Txt>
          <Txt display style={{ fontSize: 17, fontWeight: '700', color: C.goldDark, marginTop: 2 }}>{m.tier.memberDiscountPercent > 0 ? `${m.tier.memberDiscountPercent}% off` : '—'}</Txt>
          <Txt style={{ fontSize: 10, color: ink(0.45) }}>{m.tier.memberDiscountPercent > 0 ? 'Applied automatically at checkout' : 'Unlocks at Bloom'}</Txt>
        </View>
      </View>
      {m.isPlus && (
        <View style={{ marginTop: 10, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, backgroundColor: C.goldLight, paddingHorizontal: 12, paddingVertical: 5 }}>
          <Crown size={11} color={C.royalDark} />
          <Txt style={{ fontSize: 10, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase', color: C.royalDark }}>Catterfly Plus · +{Math.round(rules.earn.plusBonusRate * 100)}% points</Txt>
        </View>
      )}

      {/* ------------------------------------------------ The Butterfly Journey */}
      <SectionTitle icon={Sparkles} title="Your Butterfly Journey" sub="Cocoon → Bloom → Elysian" />
      <Card style={{ paddingHorizontal: 6, paddingBottom: 18 }}>
        <JourneyTrack tiers={m.tiers} tierIdx={m.tierIdx} progress={m.progress} describe={describe} />
      </Card>

      {/* ------------------------------------------------ Keep / renew your level */}
      {(m.status === 'at_risk' || m.status === 'grace') && m.retainRows.length > 0 && (
        <Card style={{ marginTop: 12, borderColor: C.blush, backgroundColor: 'rgba(184,87,122,0.05)' }}>
          <Txt style={{ fontSize: 11, letterSpacing: 1.4, textTransform: 'uppercase', color: C.blush }}>
            {m.status === 'grace' ? 'Grace period' : m.renewalDue ? 'Renew your level' : 'Keep your level'}
          </Txt>
          <Txt display style={{ fontSize: 16, fontWeight: '600', marginTop: 2 }}>
            {m.status === 'grace' && m.graceEndsOn
              ? `Keep ${m.tier.name.toUpperCase()} — qualify by ${formatDate(m.graceEndsOn)}`
              : m.validUntil
                ? `${m.tier.name.toUpperCase()} is valid until ${formatDate(m.validUntil)}`
                : `Keep ${m.tier.name.toUpperCase()}`}
          </Txt>
          <Txt style={{ fontSize: 11, color: ink(0.55), marginTop: 4 }}>To stay at {m.tier.name}, your last {rules.eligibility.windowMonths} months need:</Txt>
          {m.retainRows.map((r) => <RequirementBar key={r.key} r={r} />)}
          <Button fullWidth style={{ marginTop: 14 }} onPress={() => navigate('/designs')}>Shop to renew</Button>
        </Card>
      )}

      {/* ------------------------------------------------ Progress to next level */}
      <Card style={{ marginTop: 12 }}>
        {m.nextTier ? (
          <View>
            <Txt style={{ fontSize: 11, letterSpacing: 1.4, textTransform: 'uppercase', color: gld(0.9) }}>Next level</Txt>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 }}>
              <Txt display style={{ fontSize: 18, fontWeight: '600' }}>{m.nextTier.name.toUpperCase()} – {m.nextTier.tagWord}</Txt>
              <Badge tone="gold">{Math.round(m.progress * 100)}% there</Badge>
            </View>
            <View style={{ height: 8, borderRadius: 4, backgroundColor: gld(0.18), overflow: 'hidden', marginTop: 12 }}>
              <LinearGradient colors={[C.goldLight, C.gold, C.goldDark]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ width: `${Math.max(4, m.progress * 100)}%`, height: '100%', borderRadius: 4 }} />
            </View>
            <Txt style={{ fontSize: 11, color: ink(0.5), marginTop: 10 }}>
              {rules.eligibility.mode === 'all' ? 'Meet all of these within' : 'Meet any one of these within'} {rules.eligibility.windowMonths} months
              {rules.eligibility.mode === 'all' ? '' : ' (referrals & feedback count whenever earned)'}:
            </Txt>
            {m.nextRows.map((r) => <RequirementBar key={r.key} r={r} />)}
            {m.spendToNext > 0 && (
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
                <View style={{ flex: 1, borderRadius: 14, backgroundColor: gld(0.1), padding: 12 }}>
                  <Txt style={{ fontSize: 10, color: ink(0.5), textTransform: 'uppercase', letterSpacing: 1 }}>Still to spend</Txt>
                  <Txt display style={{ fontSize: 18, fontWeight: '700', color: C.royal, marginTop: 2 }}>{formatRupees(m.spendToNext)}</Txt>
                </View>
                <View style={{ flex: 1, borderRadius: 14, backgroundColor: gld(0.1), padding: 12 }}>
                  <Txt style={{ fontSize: 10, color: ink(0.5), textTransform: 'uppercase', letterSpacing: 1 }}>Points you will earn</Txt>
                  <Txt display style={{ fontSize: 18, fontWeight: '700', color: C.goldDark, marginTop: 2 }}>≈ {formatPoints(m.pointsToNext)}</Txt>
                </View>
              </View>
            )}
            <Txt style={{ fontSize: 11, color: ink(0.5), marginTop: 10, lineHeight: 16 }}>
              Your level is worked out automatically from your orders, referrals and feedback — nothing to apply for.
            </Txt>
            <Button fullWidth style={{ marginTop: 12 }} onPress={() => navigate('/designs')}>Shop to upgrade</Button>
          </View>
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Sparkles size={14} color={C.goldDark} />
            <Txt style={{ fontSize: 13, fontWeight: '600', color: C.royal, flex: 1 }}>You have reached ELYSIAN – Elevate, the highest level of The Butterfly Journey.</Txt>
          </View>
        )}
      </Card>

      {/* ------------------------------------------------ Reward points */}
      <SectionTitle icon={Sparkles} title="Reward points" sub="Available, earned, redeemed and expired" />
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <View>
            <Txt style={{ fontSize: 11, color: ink(0.5) }}>Total available points</Txt>
            <Txt display style={{ fontSize: 30, fontWeight: '700', color: C.goldDark }}>{formatPoints(m.pointsBalance)}</Txt>
          </View>
          <Badge tone="gold">Worth {formatRupees(m.pointsValue)}</Badge>
        </View>

        <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
          <PointTile icon={ArrowUp} label="Earned" value={m.pointsEarned} color={C.goldDark} bg={gld(0.1)} />
          <PointTile icon={ArrowDown} label="Redeemed" value={m.pointsRedeemed} color={C.blush} bg="rgba(184,87,122,0.08)" />
          <PointTile icon={Clock} label="Expired" value={m.pointsExpired} color={ink(0.6)} bg={roy(0.06)} />
        </View>

        {m.expiringSoon > 0 && m.nextExpiry && (
          <View style={{ marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 12, backgroundColor: 'rgba(184,87,122,0.08)', padding: 10 }}>
            <Clock size={14} color={C.blush} />
            <Txt style={{ flex: 1, fontSize: 11, color: ink(0.75), lineHeight: 16 }}>
              {formatPoints(m.expiringSoon)} points expire within 60 days (first on {formatDate(m.nextExpiry)}). Redeem them soon.
            </Txt>
          </View>
        )}

        <Button fullWidth style={{ marginTop: 14 }} onPress={() => setRedeemOpen(true)}>Redeem points</Button>

        <View style={{ height: 1, backgroundColor: gld(0.2), marginVertical: 14 }} />
        {[
          ['Welcome reward', `${formatPoints(m.breakdown.welcome)} pts`],
          ['Eligible purchases', `${formatPoints(m.breakdown.orders)} pts`],
          ...(m.breakdown.campaigns > 0 ? [['Promotional campaigns', `${formatPoints(m.breakdown.campaigns)} pts`]] : []),
          ['Referral rewards', `${formatPoints(m.breakdown.referrals)} pts${m.tier.referralBonusRate ? ` (+${Math.round(m.tier.referralBonusRate * 100)}% bonus)` : ''}`],
          ['Birthday & anniversary', `${formatPoints(m.breakdown.birthday)} pts`],
          ['Your earn rate', `${rate} pt per ₹${rules.earn.spendPerPointBlock}`],
          ['Redeem value', `${rules.redeem.pointsPerBlock} pts = ₹${rules.redeem.blockValue}`],
          ['Points validity', `${rules.redeem.expiryMonths} months from earning`],
        ].map(([k, v]) => <Row key={k} k={k} v={v} />)}
      </Card>

      {/* ------------------------------------------------ My vouchers */}
      {redemptions.length > 0 && (
        <>
          <SectionTitle icon={Ticket} title="My redeemed rewards" sub="Enter the code in the promo box at checkout" />
          <View style={{ gap: 10 }}>
            {redemptions.map((r) => {
              const used = !!r.usedAt;
              const expired = !used && r.validUntil < Date.now();
              return (
                <Card key={r.id} style={{ opacity: expired || used ? 0.55 : 1 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
                    <View style={{ flex: 1 }}>
                      <Txt style={{ fontSize: 14, fontWeight: '600' }}>{r.title}</Txt>
                      <Txt style={{ fontSize: 11, color: ink(0.55), marginTop: 2 }}>{r.detail}</Txt>
                    </View>
                    <Txt style={{ fontSize: 12, fontWeight: '700', color: C.blush }}>−{formatPoints(r.points)} pts</Txt>
                  </View>
                  <View style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 12, borderWidth: 1, borderStyle: 'dashed', borderColor: gld(0.6), backgroundColor: gld(0.08), paddingVertical: 8, paddingHorizontal: 12 }}>
                    <Txt style={{ fontSize: 15, fontWeight: '700', letterSpacing: 1.5, color: C.royal }} selectable>{r.code}</Txt>
                    <Txt style={{ fontSize: 10, color: ink(0.55) }}>{used ? 'Used' : expired ? 'Expired' : `Valid until ${formatDate(new Date(r.validUntil))}`}</Txt>
                  </View>
                </Card>
              );
            })}
          </View>
        </>
      )}

      {/* ------------------------------------------------ Level selector */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingTop: 22, paddingBottom: 2 }}>
        {m.tiers.map((t) => {
          const active = t.id === viewId;
          const isCurrent = t.id === m.tier.id;
          return (
            <Pressable
              key={t.id}
              onPress={() => setViewId(t.id)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 9, backgroundColor: active ? C.royal : '#fff', borderWidth: 1, borderColor: active ? C.royal : gld(0.4) }}
            >
              <Txt style={{ fontSize: 12, fontWeight: '600', color: active ? C.goldLight : C.royal }}>{t.name.toUpperCase()} · {t.tagWord}</Txt>
              {isCurrent && <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: active ? C.goldLight : C.goldDark }} />}
            </Pressable>
          );
        })}
      </ScrollView>
      <Txt style={{ fontSize: 11, color: ink(0.5), marginTop: 8 }}>
        {viewTier.id === m.tier.id ? `Your current level — ${viewTier.name} · ${viewTier.tagWord}` : unlocked ? `Previously unlocked — ${viewTier.name}` : `Preview — unlocks with ${describe(viewTier)}`}
      </Txt>

      {/* ------------------------------------------------ Membership benefits */}
      <SectionTitle icon={Crown} title="Membership benefits" sub={`${viewTier.name} · ${viewTier.tagWord} — ${viewTier.tagline}`} />
      <Card style={{ gap: 12 }}>
        {viewTier.benefits.map((b) => (
          <View key={b} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
            <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: unlocked ? gld(0.18) : roy(0.07), alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
              {unlocked ? <Check size={12} color={C.goldDark} strokeWidth={2.4} /> : <Lock size={10} color={ink(0.4)} />}
            </View>
            <Txt style={{ flex: 1, fontSize: 13, color: unlocked ? ink(0.85) : ink(0.55), lineHeight: 19 }}>{b}</Txt>
          </View>
        ))}
      </Card>

      {/* ------------------------------------------------ Available discounts */}
      <SectionTitle icon={Percent} title="Available offers & discounts" sub={unlocked ? 'Yours to use' : `Unlock at ${viewTier.name}`} />
      <View style={{ gap: 10 }}>
        {viewTier.discounts.map((d) => (
          <Card key={d.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, opacity: unlocked ? 1 : 0.65 }}>
            <View style={{ minWidth: 56, height: 56, borderRadius: 16, backgroundColor: unlocked ? C.royal : roy(0.12), alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }}>
              <Txt display style={{ fontSize: 16, fontWeight: '700', color: unlocked ? C.goldLight : C.royal }}>{d.value}</Txt>
            </View>
            <View style={{ flex: 1 }}>
              <Txt style={{ fontSize: 14, fontWeight: '600' }}>{d.title}</Txt>
              <Txt style={{ fontSize: 12, color: ink(0.55), marginTop: 2 }}>{d.detail}</Txt>
            </View>
            {unlocked ? <Badge tone="gold">Active</Badge> : <Lock size={14} color={ink(0.35)} />}
          </Card>
        ))}
      </View>

      {/* ------------------------------------------------ Privileges */}
      <SectionTitle icon={Gift} title="Privileges" sub="Members-only benefits at this level" />
      <View style={{ gap: 10 }}>
        {viewTier.offers.map((o) => (
          <Card key={o.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, opacity: unlocked ? 1 : 0.65 }}>
            <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: unlocked ? 'rgba(184,87,122,0.12)' : 'rgba(59,10,69,0.07)', alignItems: 'center', justifyContent: 'center' }}>
              {unlocked ? <Ticket size={16} color={C.blush} /> : <Lock size={14} color={ink(0.4)} />}
            </View>
            <View style={{ flex: 1 }}>
              <Txt style={{ fontSize: 14, fontWeight: '600' }}>{o.title}</Txt>
              <Txt style={{ fontSize: 12, color: ink(0.55), marginTop: 2 }}>{o.detail}</Txt>
            </View>
          </Card>
        ))}
      </View>
      <Pressable onPress={() => navigate('/offers')} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, marginTop: 14 }}>
        <Txt style={{ fontSize: 12, fontWeight: '600', color: C.goldDark }}>View all offers & coupon codes</Txt>
        <ChevronRight size={14} color={C.goldDark} />
      </Pressable>

      {/* ------------------------------------------------ Membership & reward history */}
      <SectionTitle icon={History} title="Membership & reward history" sub="Every point earned, redeemed or expired, and levels reached" />
      <Card>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 14 }}>
          {FILTERS.map((f) => {
            const on = f.id === filter;
            return (
              <Pressable key={f.id} onPress={() => { setFilter(f.id); setShowAll(false); }} style={{ borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6, backgroundColor: on ? C.royal : 'transparent', borderWidth: 1, borderColor: on ? C.royal : gld(0.4) }}>
                <Txt style={{ fontSize: 11, fontWeight: '600', color: on ? C.goldLight : C.royal }}>{f.label}</Txt>
              </Pressable>
            );
          })}
        </ScrollView>
        {filtered.length === 0 ? (
          <Txt style={{ fontSize: 12, color: ink(0.5), lineHeight: 17 }}>
            {filter === 'redeemed' ? 'No points redeemed yet. Use “Redeem points” above to turn them into rewards.' : filter === 'expired' ? 'No points have expired.' : 'Nothing here yet.'}
          </Txt>
        ) : (
          shownHistory.map((e, i) => <HistoryRow key={e.id} e={e} last={i === shownHistory.length - 1} />)
        )}
        {filtered.length > 6 && (
          <Pressable onPress={() => setShowAll((v) => !v)} style={{ alignItems: 'center', marginTop: 14 }}>
            <Txt style={{ fontSize: 12, fontWeight: '600', color: C.goldDark }}>{showAll ? 'Show less' : `View all ${filtered.length} entries`}</Txt>
          </Pressable>
        )}
      </Card>

      {/* ------------------------------------------------ Eligibility criteria */}
      <SectionTitle icon={ShieldCheck} title="Eligibility criteria" sub={`${rules.eligibility.mode === 'all' ? 'Meet all' : 'Meet any one'} of the criteria · last ${rules.eligibility.windowMonths} months`} />
      <Card padded={false}>
        {m.tiers.map((t, i) => {
          const isCurrent = t.id === m.tier.id;
          return (
            <View
              key={t.id}
              style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 13, paddingHorizontal: 16, backgroundColor: isCurrent ? gld(0.1) : 'transparent', borderTopWidth: i === 0 ? 0 : 1, borderTopColor: gld(0.18), borderTopLeftRadius: i === 0 ? 20 : 0, borderTopRightRadius: i === 0 ? 20 : 0, borderBottomLeftRadius: i === m.tiers.length - 1 ? 20 : 0, borderBottomRightRadius: i === m.tiers.length - 1 ? 20 : 0 }}
            >
              <View style={{ flex: 1 }}>
                <Txt style={{ fontSize: 14, fontWeight: '600' }}>{t.name.toUpperCase()} – {t.tagWord}</Txt>
                <Txt style={{ fontSize: 11, color: ink(0.5), marginTop: 1 }}>{t.pointsMultiplier}× points</Txt>
                <Txt style={{ fontSize: 12, color: C.goldDark, fontWeight: '600', marginTop: 3 }}>{describe(t)}</Txt>
              </View>
              {isCurrent && <View style={{ marginLeft: 10 }}><Badge tone="gold">You</Badge></View>}
            </View>
          );
        })}
      </Card>

      {/* ------------------------------------------------ Membership validity & rules */}
      <SectionTitle icon={CalendarDays} title="Validity, renewal & downgrade" />
      <Card style={{ gap: 4 }}>
        {m.status === 'protected' ? (
          <>
            <Row k="Status" v="Protected" strong />
            <Row k="Validity" v="Never expires" />
          </>
        ) : m.validUntil ? (
          <>
            <Row k="Level earned on" v={m.earnedOn ? formatDate(m.earnedOn) : '—'} />
            <Row k="Valid until" v={formatDate(m.validUntil)} strong />
            {m.status === 'grace' && m.graceEndsOn && <Row k="Grace period ends" v={formatDate(m.graceEndsOn)} />}
          </>
        ) : (
          <>
            <Row k="Status" v="Active" strong />
            <Row k="Validity" v="Lifetime — no expiry" />
          </>
        )}
        <View style={{ height: 1, backgroundColor: gld(0.2), marginVertical: 8 }} />
        <Txt style={{ fontSize: 11, color: ink(0.55), lineHeight: 17 }}>
          <Txt style={{ fontSize: 11, fontWeight: '700' }}>Renewal · </Txt>
          Your level renews automatically while you keep meeting its criteria. We remind you {rules.renewal.reminderDays} days before it ends if you need to shop to keep it.
        </Txt>
        <Txt style={{ fontSize: 11, color: ink(0.55), lineHeight: 17, marginTop: 6 }}>
          <Txt style={{ fontSize: 11, fontWeight: '700' }}>Downgrade · </Txt>
          {downgradeText}
        </Txt>
      </Card>

      {!m.isPlus && (
        <Pressable onPress={() => navigate('/subscription')} style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 18, borderWidth: 1, borderColor: gld(0.4), backgroundColor: gld(0.08), padding: 14 }}>
          <TrendingUp size={18} color={C.goldDark} />
          <View style={{ flex: 1 }}>
            <Txt style={{ fontSize: 13, fontWeight: '600' }}>Earn {Math.round(rules.earn.plusBonusRate * 100)}% more points</Txt>
            <Txt style={{ fontSize: 11, color: ink(0.55), marginTop: 1 }}>Join Catterfly Plus for a points bonus on every order.</Txt>
          </View>
          <ChevronRight size={15} color={roy(0.3)} />
        </Pressable>
      )}

      {/* ------------------------------------------------ Redeem sheet */}
      <Sheet visible={redeemOpen} onClose={closeRedeem} maxHeight={0.88}>
        {justRedeemed ? (
          <View style={{ alignItems: 'center' }}>
            <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: gld(0.18), alignItems: 'center', justifyContent: 'center' }}>
              <Check size={26} color={C.goldDark} strokeWidth={2.4} />
            </View>
            <Txt display style={{ fontSize: 20, fontWeight: '600', marginTop: 12 }}>Reward redeemed</Txt>
            <Txt style={{ fontSize: 13, color: ink(0.6), marginTop: 4, textAlign: 'center' }}>{justRedeemed.title} · −{formatPoints(justRedeemed.points)} points</Txt>
            <View style={{ marginTop: 16, alignSelf: 'stretch', alignItems: 'center', borderRadius: 14, borderWidth: 1, borderStyle: 'dashed', borderColor: gld(0.6), backgroundColor: gld(0.08), paddingVertical: 14 }}>
              <Txt style={{ fontSize: 10, color: ink(0.5), textTransform: 'uppercase', letterSpacing: 1.2 }}>Your code</Txt>
              <Txt style={{ fontSize: 22, fontWeight: '700', letterSpacing: 2, color: C.royal, marginTop: 2 }} selectable>{justRedeemed.code}</Txt>
              <Txt style={{ fontSize: 11, color: ink(0.55), marginTop: 4 }}>Valid until {formatDate(new Date(justRedeemed.validUntil))}</Txt>
            </View>
            <Button fullWidth style={{ marginTop: 16 }} onPress={closeRedeem}>Done</Button>
          </View>
        ) : (
          <View>
            <Txt display style={{ fontSize: 20, fontWeight: '600' }}>Redeem your points</Txt>
            <Txt style={{ fontSize: 12, color: ink(0.55), marginTop: 4 }}>
              You have {formatPoints(m.pointsBalance)} points · {rules.redeem.pointsPerBlock} pts = ₹{rules.redeem.blockValue} · minimum {formatPoints(rules.redeem.minRedeemPoints)} pts to redeem
            </Txt>
            {!!redeemMsg && <Txt style={{ fontSize: 12, color: C.blush, marginTop: 10 }}>{redeemMsg}</Txt>}
            <View style={{ gap: 10, marginTop: 14 }}>
              {rules.redeem.rewards.map((rw) => {
                const tierLocked = !!rw.minTier && tierIndex(m.tier.id) < TIER_IDS.indexOf(rw.minTier);
                const short = rw.pointsCost - m.pointsBalance;
                const blocked = tierLocked || short > 0 || m.pointsBalance < rules.redeem.minRedeemPoints;
                return (
                  <View key={rw.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, borderWidth: 1, borderColor: gld(0.35), padding: 12, opacity: blocked ? 0.7 : 1 }}>
                    <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: blocked ? roy(0.08) : C.royal, alignItems: 'center', justifyContent: 'center' }}>
                      {rw.valueRupees ? <Txt display style={{ fontSize: 12, fontWeight: '700', color: blocked ? C.royal : C.goldLight }}>₹{rw.valueRupees}</Txt> : <Gift size={18} color={blocked ? C.royal : C.goldLight} />}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Txt style={{ fontSize: 13, fontWeight: '600' }}>{rw.title}</Txt>
                      <Txt style={{ fontSize: 11, color: ink(0.55), marginTop: 1 }}>{rw.detail}</Txt>
                      <Txt style={{ fontSize: 11, fontWeight: '700', color: C.goldDark, marginTop: 3 }}>{formatPoints(rw.pointsCost)} pts</Txt>
                    </View>
                    {tierLocked ? (
                      <Badge tone="royal">{rw.minTier!.toUpperCase()}+</Badge>
                    ) : (
                      <Pressable disabled={blocked} onPress={() => askRedeem(rw)} style={{ borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: blocked ? gld(0.15) : C.royal }}>
                        <Txt style={{ fontSize: 11, fontWeight: '700', color: blocked ? ink(0.45) : C.goldLight }}>{short > 0 ? `Need ${formatPoints(short)}` : 'Redeem'}</Txt>
                      </Pressable>
                    )}
                  </View>
                );
              })}
            </View>
          </View>
        )}
      </Sheet>
    </Page>
  );
}