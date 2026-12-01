// LOCATION: src/pages/CatterflyMembership.tsx   (REPLACE the existing file — nothing else needs to change)
// My Membership (Profile → My Membership → /my-membership)
// CHANGE: prices, limits, benefit lists, comparison and terms now come from the Admin-configured plan (m.config / m.content); NEW "Free alterations" section
//         lists delivered orders and opens /alteration/:id. Earlier redesign notes:
// REDESIGN: Essentials & Signature are now two visually distinct cards (blush/dusty-rose vs deep-plum/antique-gold),
//           the customer's current plan is tagged on its card, Signature is highlighted as the upgrade for Essentials customers,
//           benefits use simple icons + one-line descriptions, price + validity are shown in a clear box, and the Upgrade / Renew
//           button sits inside the Signature card. Payment logic, context, plans file, route and Profile row are UNCHANGED.
// Needs (already in your project): lib/catterflyPlans.ts, contexts/MembershipPlanContext.tsx, route /my-membership.
import React, { useState } from 'react';
import {
  AlertCircle, BookOpen, Cake, CalendarCheck, Check, CheckCircle2, ChevronDown, ChevronUp, Clock, Crown, Eye, Headphones,
  Package, Palette, Receipt, Ruler, Scissors, Sparkles, Star, Tag, UserRound, XCircle, Zap, type LucideIcon,
} from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { Page } from '../components/layout';
import { usePlanMembership, type PlanPayment } from '../contexts/MembershipPlanContext';
import { useOrders } from '../contexts/OrderContext'; // NEW: delivered orders for alteration requests
import { useNavigate } from '../nav/router'; // NEW
import {
  planDate,
  rupees,
  type PlanBenefit,
} from '../lib/catterflyPlans';
import { C, gld, ink } from '../theme';
import { Badge, Button, Card, Sheen, Sheet, Silk, Spinner, Txt } from '../ui';

/* CATTERFLY premium palette for this page: deep plum · blush · dusty rose · antique gold · warm ivory */
const P = {
  plum: C.royal,
  plumDeep: C.royalDark,
  blush: '#f8e9eb',
  blushDeep: '#f1d5da',
  dusty: '#c48f9a',
  dustyDark: '#94616d',
  gold: C.gold,
  goldDark: C.goldDark,
  goldLight: C.goldLight,
  ivory: C.ivory,
};

/** Simple icon per benefit (matched on the benefit title). */
const ICONS: Record<string, LucideIcon> = {
  'Free Alterations': Scissors,
  'Design Preview': Eye,
  'Doorstep Representative Booking': CalendarCheck,
  'Priority Representative Booking': CalendarCheck,
  'Tailoring Queue': Package,
  'Priority Tailoring': Zap,
  'Measurement Profile': Ruler,
  'Measurement Assistance': Ruler,
  'Design Catalogue': BookOpen,
  'Order Tracking': Package,
  'Customer Support': Headphones,
  'Priority Customer Support': Headphones,
  'Personal Assistance': UserRound,
  'Personalised Design Consultation': Palette,
  'Rewards': Star,
  'Enhanced Rewards': Star,
  'Offers': Tag,
  'Exclusive Offers': Tag,
  'Early Collection Access': Sparkles,
  'Special Occasion Benefits': Cake,
};

/* ------------------------------------------------------------------ */
/* Small pieces                                                        */
/* ------------------------------------------------------------------ */

function SectionTitle({ title, sub }: { title: string; sub?: string }) {
  return (
    <View style={{ marginTop: 28, marginBottom: 12 }}>
      <Txt display style={{ fontSize: 17, fontWeight: '600', color: P.plum }}>{title}</Txt>
      {!!sub && <Txt style={{ fontSize: 11, color: ink(0.5), marginTop: 1 }}>{sub}</Txt>}
    </View>
  );
}

/** Benefit rows with a simple icon + title + one-line description. `tone` switches colours for the light / dark card. */
function BenefitList({ items, tone = 'light' }: { items: PlanBenefit[]; tone?: 'light' | 'dark' }) {
  const dark = tone === 'dark';
  return (
    <View style={{ gap: 12 }}>
      {items.map((b) => {
        const Icon = ICONS[b.title] ?? Check;
        return (
          <View key={b.title} style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: dark ? 'rgba(233,201,141,0.16)' : P.blushDeep, alignItems: 'center', justifyContent: 'center' }}>
              <Icon size={16} color={dark ? P.goldLight : P.dustyDark} />
            </View>
            <View style={{ flex: 1 }}>
              <Txt style={{ fontSize: 13, fontWeight: '600', color: dark ? P.ivory : P.plumDeep }}>{b.title}</Txt>
              <Txt style={{ fontSize: 12, lineHeight: 17, marginTop: 1, color: dark ? 'rgba(253,246,236,0.7)' : ink(0.62) }}>{b.detail}</Txt>
            </View>
          </View>
        );
      })}
    </View>
  );
}

function PlanTag({ children, dark, solid }: { children: string; dark?: boolean; solid?: boolean }) {
  return (
    <View style={{ borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, backgroundColor: solid ? P.goldLight : dark ? 'rgba(233,201,141,0.18)' : P.dusty }}>
      <Txt style={{ fontSize: 10, fontWeight: '700', letterSpacing: 0.8, color: solid ? P.plumDeep : dark ? P.goldLight : '#fff' }}>{children}</Txt>
    </View>
  );
}

function Fact({ k, v, dark }: { k: string; v: string; dark?: boolean }) {
  return (
    <View style={{ flex: 1 }}>
      <Txt style={{ fontSize: 10, letterSpacing: 0.8, textTransform: 'uppercase', color: dark ? 'rgba(253,246,236,0.55)' : ink(0.5) }}>{k}</Txt>
      <Txt style={{ fontSize: 13, fontWeight: '600', marginTop: 2, color: dark ? P.ivory : P.plumDeep }}>{v}</Txt>
    </View>
  );
}

function MoreToggle({ open, total, shown, onPress, dark }: { open: boolean; total: number; shown: number; onPress: () => void; dark?: boolean }) {
  if (total <= shown) return null;
  const col = dark ? P.goldLight : P.dustyDark;
  return (
    <Pressable onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, marginTop: 14, paddingVertical: 6 }}>
      <Txt style={{ fontSize: 12, fontWeight: '600', color: col }}>{open ? 'Show fewer benefits' : `View all ${total} benefits`}</Txt>
      {open ? <ChevronUp size={14} color={col} /> : <ChevronDown size={14} color={col} />}
    </Pressable>
  );
}

function UsageBar({ label, used, limit, note }: { label: string; used: number; limit?: number; note?: string }) {
  const ratio = limit ? Math.min(1, used / limit) : 0;
  return (
    <View style={{ marginTop: 12 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
        <Txt style={{ fontSize: 12, fontWeight: '600', flex: 1 }}>{label}</Txt>
        <Txt style={{ fontSize: 12, color: ink(0.6), fontWeight: '600' }}>{limit ? `${used} / ${limit} used` : `${used} used`}</Txt>
      </View>
      {limit ? (
        <View style={{ height: 6, borderRadius: 3, backgroundColor: gld(0.18), overflow: 'hidden', marginTop: 6 }}>
          <View style={{ width: `${Math.max(used > 0 ? 4 : 0, ratio * 100)}%`, height: '100%', borderRadius: 3, backgroundColor: C.goldDark }} />
        </View>
      ) : null}
      {!!note && <Txt style={{ fontSize: 10, color: ink(0.45), marginTop: 4 }}>{note}</Txt>}
    </View>
  );
}

const PAY_PILL = {
  success: { label: 'Successful', fg: C.emerald, bg: 'rgba(5,150,105,0.1)', Icon: CheckCircle2 },
  pending: { label: 'Pending', fg: C.goldDark, bg: gld(0.16), Icon: Clock },
  failed: { label: 'Failed', fg: C.red, bg: 'rgba(239,68,68,0.1)', Icon: XCircle },
} as const;

function PaymentRow({ p, last }: { p: PlanPayment; last: boolean }) {
  const s = PAY_PILL[p.status];
  return (
    <View style={{ paddingVertical: 12, borderBottomWidth: last ? 0 : 1, borderBottomColor: gld(0.15) }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Txt style={{ fontSize: 13, fontWeight: '600' }}>CATTERFLY Signature · 1 year</Txt>
          <Txt style={{ fontSize: 11, color: ink(0.5), marginTop: 2 }}>{planDate(p.at)} · {p.methodLabel}</Txt>
          {!!p.gatewayRef && <Txt style={{ fontSize: 10, color: ink(0.4), marginTop: 1 }}>Ref {p.gatewayRef}</Txt>}
          {p.status === 'failed' && !!p.failureReason && <Txt style={{ fontSize: 11, color: C.red, marginTop: 2 }}>{p.failureReason}</Txt>}
        </View>
        <View style={{ alignItems: 'flex-end', gap: 6 }}>
          <Txt style={{ fontSize: 14, fontWeight: '700', color: C.royalDark }}>{rupees(p.amount)}</Txt>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, backgroundColor: s.bg, paddingHorizontal: 8, paddingVertical: 3 }}>
            <s.Icon size={11} color={s.fg} />
            <Txt style={{ fontSize: 10, fontWeight: '700', color: s.fg }}>{s.label}</Txt>
          </View>
        </View>
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

type Phase = 'review' | 'paying' | 'done';

const SHOWN = 5;

export default function CatterflyMembership() {
  const m = usePlanMembership();
  const navigate = useNavigate();
  const { orders } = useOrders();
  // Prices, limits and benefit wording come from the Admin-configured plan (see lib/catterflyPlans.ts → PlanConfig).
  const PLAN_CONFIG = m.config;
  const { essentialsBenefits: ESSENTIALS_BENEFITS, signatureBenefits: SIGNATURE_BENEFITS, comparison: COMPARISON_ROWS, terms: SIGNATURE_TERMS } = m.content;
  const deliveredOrders = orders.filter((o) => o.stage === 'Delivered' && !o.materialOnly);
  const [allEss, setAllEss] = useState(false);
  const [allSig, setAllSig] = useState(false);
  const [compare, setCompare] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [phase, setPhase] = useState<Phase>('review');
  const [result, setResult] = useState<{ status: 'success' | 'pending' | 'failed'; message: string } | null>(null);
  const [checking, setChecking] = useState(false);

  const { amount, isIntro } = m.price;
  const isRenew = m.status === 'Expired' || m.isSignature;
  const ctaLabel = isRenew ? 'Renew Signature' : 'Upgrade to Signature';
  const showCta = !m.isSignature || m.canRenew;
  const onEssentials = !m.isSignature;
  const saving = PLAN_CONFIG.regularPrice - amount;

  const statusText = m.status === 'Active' ? 'Active' : m.status === 'Expired' ? 'Expired' : 'Free';
  const alterLimit = m.alterationLimit();
  const alterUsed = m.isSignature ? m.usedCount('alteration') : null;

  const openSheet = () => {
    setAgreed(false);
    setPhase('review');
    setResult(null);
    setSheet(true);
  };

  const pay = async () => {
    if (!agreed || phase === 'paying') return;
    setPhase('paying');
    const r = await m.purchaseSignature();
    setResult(r);
    setPhase('done');
  };

  const recheck = async () => {
    setChecking(true);
    const r = await m.recheckPending();
    setChecking(false);
    if (r) {
      setResult(r);
      setPhase('done');
      setSheet(true);
    }
  };

  const closeSheet = () => {
    if (phase === 'paying') return; // do not dismiss while the payment is running
    setSheet(false);
  };

  const essBenefits = allEss ? ESSENTIALS_BENEFITS : ESSENTIALS_BENEFITS.slice(0, SHOWN);
  const sigBenefits = allSig ? SIGNATURE_BENEFITS : SIGNATURE_BENEFITS.slice(0, SHOWN);

  return (
    <Page title="My Membership" contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 40 }}>
      {/* ---- Current plan summary ---- */}
      <Silk style={{ borderRadius: 22, padding: 18 }}>
        <Sheen />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(233,201,141,0.2)', alignItems: 'center', justifyContent: 'center' }}>
            {m.isSignature ? <Crown size={20} color={P.goldLight} /> : <Sparkles size={20} color={P.goldLight} />}
          </View>
          <View style={{ flex: 1 }}>
            <Txt style={{ fontSize: 10, letterSpacing: 1.4, textTransform: 'uppercase', color: 'rgba(253,246,236,0.6)' }}>Your current plan</Txt>
            <Txt display style={{ fontSize: 19, fontWeight: '600', color: P.ivory }}>CATTERFLY {m.isSignature ? 'SIGNATURE' : 'ESSENTIALS'}</Txt>
          </View>
          <View style={{ borderRadius: 999, backgroundColor: m.status === 'Expired' ? 'rgba(239,68,68,0.25)' : P.goldLight, paddingHorizontal: 12, paddingVertical: 5 }}>
            <Txt style={{ fontSize: 11, fontWeight: '700', color: m.status === 'Expired' ? '#fecaca' : P.plumDeep }}>{statusText}</Txt>
          </View>
        </View>

        <View style={{ marginTop: 14, borderTopWidth: 1, borderTopColor: 'rgba(233,201,141,0.2)', paddingTop: 12, flexDirection: 'row', gap: 12 }}>
          <Fact dark k="Customer ID" v={m.customerId || '—'} />
          {m.activatedAt ? <Fact dark k="Started" v={planDate(m.activatedAt)} /> : null}
          {m.expiresAt ? <Fact dark k={m.status === 'Expired' ? 'Expired on' : 'Valid till'} v={planDate(m.expiresAt)} /> : null}
          {!m.activatedAt && !m.expiresAt ? <Fact dark k="Validity" v="No expiry" /> : null}
        </View>
        {m.isSignature && m.daysLeft !== null ? (
          <Txt style={{ marginTop: 10, fontSize: 11, color: P.goldLight }}>{m.daysLeft} days remaining{m.canRenew ? ' — renew now to keep your benefits.' : '.'}</Txt>
        ) : null}
        {m.status === 'Expired' && (
          <Txt style={{ marginTop: 10, fontSize: 11, color: '#fecaca' }}>Your Signature membership has expired. Essentials benefits apply — renew to get Signature benefits back.</Txt>
        )}
      </Silk>

      {m.hasPendingPayment && (
        <Card style={{ marginTop: 14, borderColor: P.goldDark, flexDirection: 'row', gap: 10, alignItems: 'center' }}>
          <Clock size={18} color={P.goldDark} />
          <View style={{ flex: 1 }}>
            <Txt style={{ fontSize: 13, fontWeight: '600' }}>Membership payment pending</Txt>
            <Txt style={{ fontSize: 11, color: ink(0.55), marginTop: 1 }}>Signature is not active yet. It will be activated once the payment is confirmed.</Txt>
          </View>
          <Pressable onPress={recheck} disabled={checking} style={{ borderRadius: 999, borderWidth: 1, borderColor: P.goldDark, paddingHorizontal: 12, paddingVertical: 6 }}>
            <Txt style={{ fontSize: 11, fontWeight: '700', color: P.goldDark }}>{checking ? 'Checking…' : 'Check'}</Txt>
          </Pressable>
        </Card>
      )}

      <SectionTitle title="Choose your membership" sub="Two plans, one CATTERFLY experience" />

      {/* ---- ESSENTIALS card (light · blush & dusty rose) ---- */}
      <View style={{ borderRadius: 24, backgroundColor: P.blush, borderWidth: onEssentials ? 2 : 1, borderColor: onEssentials ? P.dusty : P.blushDeep, padding: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Txt style={{ fontSize: 10, letterSpacing: 1.6, color: P.dustyDark, fontWeight: '700' }}>CATTERFLY</Txt>
            <Txt display style={{ fontSize: 24, fontWeight: '700', color: P.plum, marginTop: 2 }}>Essentials</Txt>
            <Txt style={{ fontSize: 12, color: ink(0.6), marginTop: 2 }}>Everything you need to get started</Txt>
          </View>
          {onEssentials ? <PlanTag>YOUR PLAN</PlanTag> : null}
        </View>

        <View style={{ flexDirection: 'row', marginTop: 16, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.7)', padding: 12, gap: 12 }}>
          <Fact k="Price" v="Free" />
          <Fact k="Validity" v="Lifetime" />
          <Fact k="Activation" v="Automatic" />
        </View>

        <Txt style={{ fontSize: 11, fontWeight: '700', letterSpacing: 1, color: P.dustyDark, marginTop: 18, marginBottom: 12 }}>WHAT’S INCLUDED</Txt>
        <BenefitList items={essBenefits} />
        <MoreToggle open={allEss} total={ESSENTIALS_BENEFITS.length} shown={SHOWN} onPress={() => setAllEss((v) => !v)} />
      </View>

      {/* ---- SIGNATURE card (deep plum · antique gold) ---- */}
      <View style={{ marginTop: 18 }}>
        <Silk style={{ borderRadius: 24, padding: 18, borderWidth: 2, borderColor: P.gold }}>
          <Sheen />
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Crown size={13} color={P.goldLight} />
                <Txt style={{ fontSize: 10, letterSpacing: 1.6, color: P.goldLight, fontWeight: '700' }}>CATTERFLY</Txt>
              </View>
              <Txt display style={{ fontSize: 24, fontWeight: '700', color: P.ivory, marginTop: 2 }}>Signature</Txt>
              <Txt style={{ fontSize: 12, color: 'rgba(253,246,236,0.7)', marginTop: 2 }}>Priority services & personal assistance</Txt>
            </View>
            {m.isSignature ? <PlanTag solid>YOUR PLAN</PlanTag> : <PlanTag dark>RECOMMENDED UPGRADE</PlanTag>}
          </View>

          {/* price + validity — transparent */}
          <View style={{ marginTop: 16, borderRadius: 14, backgroundColor: 'rgba(233,201,141,0.12)', borderWidth: 1, borderColor: 'rgba(233,201,141,0.3)', padding: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
              <Txt display style={{ fontSize: 30, fontWeight: '700', color: P.goldLight }}>{rupees(amount)}</Txt>
              <Txt style={{ fontSize: 12, color: 'rgba(253,246,236,0.7)' }}>/ {PLAN_CONFIG.validityMonths} months</Txt>
              {isIntro ? <Txt style={{ fontSize: 13, color: 'rgba(253,246,236,0.5)', textDecorationLine: 'line-through' }}>{rupees(PLAN_CONFIG.regularPrice)}</Txt> : null}
            </View>
            {isIntro && m.introSlotsLeft > 0 ? (
              <Txt style={{ fontSize: 11, color: P.goldLight, marginTop: 4 }}>
                Introductory offer — save {rupees(saving)} · first {PLAN_CONFIG.introLimit} customers · {m.introSlotsLeft} places left
              </Txt>
            ) : (
              <Txt style={{ fontSize: 11, color: 'rgba(253,246,236,0.6)', marginTop: 4 }}>Regular price {rupees(PLAN_CONFIG.regularPrice)} · current annual fee {rupees(PLAN_CONFIG.annualFee)}</Txt>
            )}
            <View style={{ height: 1, backgroundColor: 'rgba(233,201,141,0.2)', marginVertical: 12 }} />
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Fact dark k="Validity" v={`${PLAN_CONFIG.validityMonths} months`} />
              <Fact dark k={m.isSignature ? (m.status === 'Expired' ? 'Expired on' : 'Valid till') : 'Starts'} v={m.expiresAt ? planDate(m.expiresAt) : 'On payment'} />
            </View>
            {m.isSignature && m.expiresAt ? (
              <Txt style={{ fontSize: 10, color: 'rgba(253,246,236,0.55)', marginTop: 8 }}>Renewal is added after your current expiry date — you never lose remaining days.</Txt>
            ) : null}
          </View>

          {onEssentials ? (
            <Txt style={{ fontSize: 12, color: P.goldLight, marginTop: 14, fontWeight: '600' }}>Everything in Essentials, plus:</Txt>
          ) : (
            <Txt style={{ fontSize: 11, fontWeight: '700', letterSpacing: 1, color: P.goldLight, marginTop: 14 }}>YOUR BENEFITS</Txt>
          )}
          <View style={{ marginTop: 12 }}>
            <BenefitList items={sigBenefits} tone="dark" />
          </View>
          <MoreToggle dark open={allSig} total={SIGNATURE_BENEFITS.length} shown={SHOWN} onPress={() => setAllSig((v) => !v)} />

          {/* Upgrade / Renew */}
          {showCta && !m.hasPendingPayment ? (
            <Button fullWidth style={{ marginTop: 18 }} onPress={openSheet}>
              <Crown size={16} color={P.plumDeep} />
              <Txt style={{ color: P.plumDeep, fontSize: 15, fontWeight: '600' }}>{ctaLabel} · {rupees(amount)}</Txt>
            </Button>
          ) : m.isSignature && !m.hasPendingPayment ? (
            <View style={{ marginTop: 18, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(233,201,141,0.4)', paddingVertical: 12, alignItems: 'center' }}>
              <Txt style={{ fontSize: 12, color: P.goldLight, fontWeight: '600' }}>Active until {m.expiresAt ? planDate(m.expiresAt) : '—'} · renewal opens {PLAN_CONFIG.renewWindowDays} days before expiry</Txt>
            </View>
          ) : null}
        </Silk>
      </View>

      {/* ---- Comparison (collapsed by default to keep the page simple) ---- */}
      <Pressable onPress={() => setCompare((v) => !v)} style={{ marginTop: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View>
          <Txt display style={{ fontSize: 17, fontWeight: '600', color: P.plum }}>Compare plans</Txt>
          <Txt style={{ fontSize: 11, color: ink(0.5), marginTop: 1 }}>Side by side</Txt>
        </View>
        {compare ? <ChevronUp size={18} color={P.dustyDark} /> : <ChevronDown size={18} color={P.dustyDark} />}
      </Pressable>
      {compare && (
        <Card padded={false} style={{ overflow: 'hidden', marginTop: 12, borderColor: P.blushDeep }}>
          <View style={{ flexDirection: 'row', backgroundColor: P.plum, paddingVertical: 10, paddingHorizontal: 12 }}>
            <Txt style={{ flex: 1.1, fontSize: 10, fontWeight: '700', color: P.goldLight, letterSpacing: 0.6 }}>FEATURE</Txt>
            <Txt style={{ flex: 1, fontSize: 10, fontWeight: '700', color: P.blushDeep, letterSpacing: 0.6 }}>ESSENTIALS</Txt>
            <Txt style={{ flex: 1, fontSize: 10, fontWeight: '700', color: P.goldLight, letterSpacing: 0.6 }}>SIGNATURE</Txt>
          </View>
          {COMPARISON_ROWS.map((r, i) => (
            <View key={r.feature} style={{ flexDirection: 'row', gap: 8, paddingVertical: 10, paddingHorizontal: 12, backgroundColor: i % 2 ? P.blush : P.ivory }}>
              <Txt style={{ flex: 1.1, fontSize: 11, fontWeight: '600', color: P.plumDeep }}>{r.feature}</Txt>
              <Txt style={{ flex: 1, fontSize: 11, color: ink(0.65) }}>{r.essentials}</Txt>
              <Txt style={{ flex: 1, fontSize: 11, color: P.goldDark, fontWeight: '600' }}>{r.signature}</Txt>
            </View>
          ))}
        </Card>
      )}

      {/* ---- Usage ---- */}
      <SectionTitle title="Your benefits & usage" sub={`Based on your ${m.isSignature ? 'Signature' : 'Essentials'} plan`} />
      <Card style={{ borderColor: P.blushDeep, backgroundColor: P.ivory }}>
        <View style={{ borderRadius: 14, backgroundColor: P.blush, padding: 12 }}>
          <Txt style={{ fontSize: 11, color: ink(0.55) }}>Remaining alteration allowance</Txt>
          {m.isSignature ? (
            <Txt display style={{ fontSize: 22, fontWeight: '700', color: P.plum, marginTop: 2 }}>
              {m.alterationsLeft()} <Txt style={{ fontSize: 12, color: ink(0.5) }}>of {alterLimit} this membership year</Txt>
            </Txt>
          ) : (
            <Txt display style={{ fontSize: 22, fontWeight: '700', color: P.plum, marginTop: 2 }}>
              {alterLimit} <Txt style={{ fontSize: 12, color: ink(0.5) }}>free alterations on every order</Txt>
            </Txt>
          )}
        </View>

        <Txt style={{ fontSize: 12, color: ink(0.55), marginTop: 16 }}>Benefits utilised</Txt>
        <UsageBar
          label="Free alterations"
          used={m.isSignature ? (alterUsed as number) : m.usedCount('alteration')}
          limit={m.isSignature ? alterLimit : undefined}
          note={m.isSignature ? undefined : `Essentials allows ${alterLimit} per order — the balance is tracked order by order.`}
        />
        <UsageBar label="Design previews" used={m.usedCount('preview')} note={`Up to ${m.previewLimit} per order`} />
        <UsageBar label="Representative bookings" used={m.usedCount('representative')} />
      </Card>

      {/* ---- Request a free alteration (NEW) ---- */}
      <SectionTitle title="Free alterations" sub="Request one for a delivered order" />
      <Card style={{ borderColor: P.blushDeep }}>
        {deliveredOrders.length === 0 ? (
          <Txt style={{ fontSize: 12, color: ink(0.55) }}>Once an order is delivered you can request a free alteration here.</Txt>
        ) : (
          deliveredOrders.slice(0, 5).map((o, i) => {
            const left = m.alterationsLeft(o.id);
            return (
              <Pressable
                key={o.id}
                onPress={() => navigate(`/alteration/${o.id}`)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: P.blushDeep }}
              >
                <Scissors size={16} color={P.dustyDark} />
                <View style={{ flex: 1 }}>
                  <Txt numberOfLines={1} style={{ fontSize: 13, fontWeight: '600' }}>{o.designName}</Txt>
                  <Txt style={{ fontSize: 11, color: ink(0.5), marginTop: 1 }}>#{o.id} · {left} free {left === 1 ? 'alteration' : 'alterations'} left{m.isSignature ? ' this year' : ' for this order'}</Txt>
                </View>
                <Txt style={{ fontSize: 11, fontWeight: '700', color: left > 0 ? P.goldDark : ink(0.4) }}>{left > 0 ? 'Request' : 'Used up'}</Txt>
              </Pressable>
            );
          })
        )}
      </Card>

      {/* ---- Payment history ---- */}
      <SectionTitle title="Payment history" sub="Membership payments only" />
      <Card style={{ borderColor: P.blushDeep }}>
        {m.payments.length === 0 ? (
          <View style={{ alignItems: 'center', paddingVertical: 16, gap: 6 }}>
            <Receipt size={22} color={ink(0.3)} />
            <Txt style={{ fontSize: 12, color: ink(0.5) }}>No membership payments yet.</Txt>
          </View>
        ) : (
          m.payments.map((p, i) => <PaymentRow key={p.id} p={p} last={i === m.payments.length - 1} />)
        )}
      </Card>

      {/* ---- Purchase / renew sheet ---- */}
      <Sheet visible={sheet} onClose={closeSheet}>
        {phase === 'done' && result ? (
          <View style={{ alignItems: 'center', paddingVertical: 8 }}>
            {result.status === 'success' ? <CheckCircle2 size={48} color={C.emerald} /> : result.status === 'pending' ? <Clock size={48} color={C.goldDark} /> : <AlertCircle size={48} color={C.red} />}
            <Txt display style={{ fontSize: 20, fontWeight: '600', marginTop: 12, textAlign: 'center' }}>
              {result.status === 'success' ? 'Welcome to Signature' : result.status === 'pending' ? 'Payment pending' : 'Payment failed'}
            </Txt>
            <Txt style={{ fontSize: 13, color: ink(0.65), marginTop: 8, textAlign: 'center', lineHeight: 19 }}>{result.message}</Txt>
            {result.status === 'success' && m.activatedAt && m.expiresAt ? (
              <View style={{ alignSelf: 'stretch', marginTop: 16, borderRadius: 14, backgroundColor: gld(0.1), padding: 14, gap: 4 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Txt style={{ fontSize: 12, color: ink(0.55) }}>Activation date</Txt>
                  <Txt style={{ fontSize: 12, fontWeight: '600' }}>{planDate(m.activatedAt)}</Txt>
                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Txt style={{ fontSize: 12, color: ink(0.55) }}>Expiry date</Txt>
                  <Txt style={{ fontSize: 12, fontWeight: '600' }}>{planDate(m.expiresAt)}</Txt>
                </View>
              </View>
            ) : null}
            <View style={{ alignSelf: 'stretch', marginTop: 20, gap: 10 }}>
              {result.status === 'failed' && <Button fullWidth onPress={() => setPhase('review')}>Try again</Button>}
              <Button fullWidth variant={result.status === 'failed' ? 'outline' : 'gold'} onPress={() => setSheet(false)}>{result.status === 'success' ? 'Done' : 'Close'}</Button>
            </View>
          </View>
        ) : (
          <View>
            <Txt display style={{ fontSize: 20, fontWeight: '600' }}>{isRenew ? 'Renew' : 'Upgrade to'} CATTERFLY Signature</Txt>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 8 }}>
              <Txt display style={{ fontSize: 28, fontWeight: '700', color: C.goldDark }}>{rupees(amount)}</Txt>
              <Txt style={{ fontSize: 12, color: ink(0.5) }}>/ {PLAN_CONFIG.validityMonths} months</Txt>
              <Txt style={{ fontSize: 12, color: ink(0.4), textDecorationLine: 'line-through' }}>{rupees(PLAN_CONFIG.regularPrice)}</Txt>
            </View>
            {isIntro && <View style={{ marginTop: 6 }}><Badge tone="blush">Introductory offer applied</Badge></View>}
            <Txt style={{ fontSize: 12, color: ink(0.6), marginTop: 8 }}>
              Valid for {PLAN_CONFIG.validityMonths} months from activation{m.isSignature && m.expiresAt ? ` — renewal is added after your current expiry (${planDate(m.expiresAt)})` : ''}.
            </Txt>

            <Txt style={{ fontSize: 12, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase', color: C.goldDark, marginTop: 20, marginBottom: 10 }}>Benefits</Txt>
            <BenefitList items={SIGNATURE_BENEFITS} />

            <Txt style={{ fontSize: 12, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase', color: C.goldDark, marginTop: 22, marginBottom: 10 }}>Terms & conditions</Txt>
            <View style={{ gap: 6 }}>
              {SIGNATURE_TERMS.map((t, i) => (
                <Txt key={i} style={{ fontSize: 11, color: ink(0.6), lineHeight: 16 }}>{i + 1}. {t}</Txt>
              ))}
            </View>

            <Pressable onPress={() => setAgreed((a) => !a)} accessibilityRole="checkbox" accessibilityState={{ checked: agreed }} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 18 }}>
              <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: C.goldDark, backgroundColor: agreed ? C.goldDark : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                {agreed ? <Check size={14} color="#fff" strokeWidth={3} /> : null}
              </View>
              <Txt style={{ flex: 1, fontSize: 12 }}>I have read and agree to the membership terms and conditions.</Txt>
            </Pressable>

            <Button fullWidth disabled={!agreed || phase === 'paying'} style={{ marginTop: 18 }} onPress={pay}>
              {phase === 'paying' ? (
                <>
                  <Spinner size={16} color={C.royalDark} track="rgba(38,5,48,0.25)" />
                  <Txt style={{ color: C.royalDark, fontSize: 15, fontWeight: '600' }}>Verifying payment…</Txt>
                </>
              ) : (
                `Proceed to pay ${rupees(amount)}`
              )}
            </Button>
            {phase === 'paying' && <Txt style={{ fontSize: 11, color: ink(0.5), textAlign: 'center', marginTop: 8 }}>Please do not close the app while we confirm your payment.</Txt>}
          </View>
        )}
      </Sheet>
    </Page>
  );
}