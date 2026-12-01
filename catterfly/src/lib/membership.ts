// CHANGE: reward points for an order are multiplied by order.planBenefits.pointsMultiplier (CATTERFLY Signature bonus, Admin-configurable).
// LOCATION: src/lib/membership.ts   (REPLACE the existing file)
// CATTERFLY Membership — "THE BUTTERFLY JOURNEY": COCOON (Discover) → BLOOM (Shine) → ELYSIAN (Elevate).
// The ENGINE: works out the customer's level, progress, points ledger (earned / redeemed / expired) and history.
// Every number comes from the Admin rules (lib/membershipRules.ts → RewardsContext), nothing is hard-coded here.
// Everything is derived from data the app already has (orders, referrals, reviews, Catterfly Plus, birthday).
import { useMemo } from 'react';
import { useOrders } from '../contexts/OrderContext';
import { useReferral } from '../contexts/ReferralContext';
import { useRewards } from '../contexts/RewardsContext';
import { useSubscription } from '../contexts/SubscriptionContext';
import { useUser } from '../contexts/UserContext';
import {
  DEFAULT_RULES,
  TIER_IDS,
  type Campaign,
  type CriterionKey,
  type MembershipRules,
  type TierCriteria,
  type TierId,
} from './membershipRules';
import type { Order, SpecialDate } from '../types';

export type { TierId, CriterionKey };

export interface MembershipDiscount {
  id: string;
  title: string;
  detail: string;
  /** Shown as the big badge, e.g. "5%" or "FREE" */
  value: string;
}

export interface MembershipOffer {
  id: string;
  title: string;
  detail: string;
}

export interface Tier {
  id: TierId;
  name: string;
  /** One-word promise shown beside the level name — Discover / Shine / Elevate */
  tagWord: string;
  stageLabel: string;
  tagline: string;
  /** What the customer must achieve (Admin-configured) */
  criteria: TierCriteria;
  /** Points earned per ₹10 spent (before the Catterfly Plus bonus) */
  pointsMultiplier: number;
  /** Extra bonus on referral points (0.25 = +25%) */
  referralBonusRate: number;
  memberDiscountPercent: number;
  birthdayPoints: number;
  anniversaryPoints: number;
  benefits: string[];
  discounts: MembershipDiscount[];
  offers: MembershipOffer[];
  /** Gradient used on the level's card / chips */
  accent: string;
  /** Two-stop gradient for the level's badge / medal */
  gradient: [string, string];
  tone: 'gold' | 'purple' | 'blush';
}

export type MembershipEventKind = 'welcome' | 'order' | 'campaign' | 'referral' | 'birthday' | 'anniversary' | 'level' | 'redeem' | 'expire';

/** One line of the membership history / reward-transaction history. */
export interface MembershipEvent {
  id: string;
  kind: MembershipEventKind;
  title: string;
  detail: string;
  /** null when the app has no date for it (e.g. referral rewards) */
  date: Date | null;
  /** + earned / − redeemed or expired; 0 for level-up milestones */
  points: number;
}

export interface ReferralInput {
  name: string;
  reward: number;
  status?: string;
}

export interface RedemptionInput {
  id: string;
  date: Date;
  points: number;
  detail: string;
}

export interface RequirementRow {
  key: CriterionKey;
  label: string;
  have: number;
  need: number;
  met: boolean;
  /** 0‒1 */
  ratio: number;
  haveText: string;
  needText: string;
}

export const MEMBERSHIP_CONFIG = {
  programmeName: 'CATTERFLY Membership',
  journeyName: 'The Butterfly Journey',
} as const;

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/** Parses the app's "02 Mar 2026" date strings (Hermes-safe; returns null if it can't). */
export function parseAppDate(s?: string): Date | null {
  if (!s) return null;
  const m = s.trim().match(/^(\d{1,2})\s+([A-Za-z]{3})[a-z]*\.?\s+(\d{4})$/);
  if (!m) return null;
  const mi = MONTHS.indexOf(m[2].toLowerCase());
  if (mi < 0) return null;
  return new Date(Number(m[3]), mi, Number(m[1]));
}

/** Parses DD/MM/YYYY (the format used for date of birth & special dates). */
export function parseSlashDate(s?: string): { d: number; m: number; y: number } | null {
  if (!s) return null;
  const x = s.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!x) return null;
  return { d: Number(x[1]), m: Number(x[2]), y: Number(x[3]) };
}

/** Parses YYYY-MM-DD (campaign dates). End dates are inclusive (end of that day). */
function parseIso(s: string, endOfDay = false): Date | null {
  const x = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!x) return null;
  return endOfDay ? new Date(Number(x[1]), Number(x[2]) - 1, Number(x[3]), 23, 59, 59) : new Date(Number(x[1]), Number(x[2]) - 1, Number(x[3]));
}

export function addMonths(d: Date, n: number): Date {
  const r = new Date(d.getTime());
  r.setMonth(r.getMonth() + n);
  return r;
}

export function addDays(d: Date, n: number): Date {
  return new Date(d.getTime() + n * 24 * 60 * 60 * 1000);
}

export const formatDate = (d: Date) => d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
export const formatRupees = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;
export const formatPoints = (n: number) => Math.round(n).toLocaleString('en-IN');

/** Orders that count: paid ones (undefined paymentStatus = old, already-paid order). */
const isPaid = (o: Order) => o.paymentStatus === undefined || o.paymentStatus === 'paid';
const isCompleted = (o: Order) => o.stage === 'Delivered';

/* ------------------------------------------------------------------ */
/* Levels (built from the Admin rules)                                 */
/* ------------------------------------------------------------------ */

export const CRITERION_LABEL: Record<CriterionKey, string> = {
  spend: 'Qualifying purchases',
  orders: 'Completed orders',
  referrals: 'Successful referrals',
  engagement: 'Reviews & feedback shared',
};

const fmtCriterion = (key: CriterionKey, n: number) => (key === 'spend' ? formatRupees(n) : String(n));

export function buildTiers(rules: MembershipRules): Tier[] {
  const T = rules.tiers;
  const pts = (n: number) => formatPoints(n);
  const x = (n: number) => `${String(n).replace(/\.?0+$/, '')}×`;
  const pct = (n: number) => `${Math.round(n * 100)}%`;
  const welcome = rules.earn.welcomePoints;

  const cocoon: Tier = {
    id: 'cocoon',
    name: 'Cocoon',
    tagWord: 'Discover',
    stageLabel: 'Level 1',
    tagline: 'Discover your style and begin your journey.',
    ...T.cocoon,
    accent: '#b8577a',
    gradient: ['#f3c2d3', '#b8577a'],
    tone: 'blush',
    benefits: [
      `Welcome reward points — ${pts(welcome)} points on joining`,
      `Birthday and special-day rewards — ${pts(T.cocoon.birthdayPoints)} birthday points`,
      'Access to regular offers and promotions',
      'Participation in referral programmes',
      'Access to the standard customer catalogue',
    ],
    discounts: [
      { id: 'c1', title: 'Welcome discount', detail: 'On your first custom order above ₹1,499 · code CAT10', value: '10%' },
      { id: 'c2', title: 'Free delivery', detail: 'On all prepaid orders · code FREESHIP', value: 'FREE' },
    ],
    offers: [
      { id: 'co1', title: 'Birthday & special-day rewards', detail: `${pts(T.cocoon.birthdayPoints)} points on your birthday, ${pts(T.cocoon.anniversaryPoints)} on special days` },
      { id: 'co2', title: 'Regular offers & promotions', detail: 'Access to every standard offer and coupon in the app' },
      { id: 'co3', title: 'Referral programme', detail: 'Earn ₹200 for every friend who joins and orders' },
    ],
  };

  const bloom: Tier = {
    id: 'bloom',
    name: 'Bloom',
    tagWord: 'Shine',
    stageLabel: 'Level 2',
    tagline: 'Celebrate your individuality and shine with confidence.',
    ...T.bloom,
    accent: '#5a1868',
    gradient: ['#b07ac2', '#3b0a45'],
    tone: 'purple',
    benefits: [
      `Higher reward-point earning — ${x(T.bloom.pointsMultiplier)} points on every order`,
      `Exclusive ${T.bloom.memberDiscountPercent}% membership discount on custom stitching`,
      'Early access to selected collections',
      'Special promotional offers',
      `Additional referral benefits — +${pct(T.bloom.referralBonusRate)} bonus points on referral rewards`,
      `Birthday and anniversary privileges — ${pts(T.bloom.birthdayPoints)} / ${pts(T.bloom.anniversaryPoints)} points`,
    ],
    discounts: [
      { id: 'b1', title: 'Membership discount', detail: 'On custom blouse, kurti & chudi stitching', value: `${T.bloom.memberDiscountPercent}%` },
      { id: 'b2', title: 'Free delivery', detail: 'On all prepaid orders · code FREESHIP', value: 'FREE' },
    ],
    offers: [
      { id: 'bo1', title: 'Early access', detail: 'See and order selected collections before everyone else' },
      { id: 'bo2', title: 'Special promotional offers', detail: 'Promotions reserved for Bloom and Elysian members' },
      { id: 'bo3', title: 'Birthday & anniversary privileges', detail: `${pts(T.bloom.birthdayPoints)} points on your birthday, ${pts(T.bloom.anniversaryPoints)} on your anniversary` },
      { id: 'bo4', title: 'Referral bonus', detail: `+${pct(T.bloom.referralBonusRate)} bonus points on every referral reward you earn` },
    ],
  };

  const elysian: Tier = {
    id: 'elysian',
    name: 'Elysian',
    tagWord: 'Elevate',
    stageLabel: 'Level 3',
    tagline: 'An elevated experience for extraordinary women.',
    ...T.elysian,
    accent: '#a97c3f',
    gradient: ['#f6e2b3', '#a97c3f'],
    tone: 'gold',
    benefits: [
      `Premium reward-point benefits — ${x(T.elysian.pointsMultiplier)} points on every order`,
      `Exclusive ${T.elysian.memberDiscountPercent}% discount on custom stitching, plus members-only offers`,
      'Early access to all new collections and launches',
      'Priority customer support',
      `Special birthday and anniversary gifts & privileges — ${pts(T.elysian.birthdayPoints)} / ${pts(T.elysian.anniversaryPoints)} points`,
      `Premium referral rewards — +${pct(T.elysian.referralBonusRate)} bonus points on referral rewards`,
      'Exclusive customer appreciation benefits',
    ],
    discounts: [
      { id: 'e1', title: 'Exclusive discount', detail: 'On all custom stitching orders', value: `${T.elysian.memberDiscountPercent}%` },
      { id: 'e2', title: 'Free delivery', detail: 'On every order, pan-serviceable areas', value: 'FREE' },
    ],
    offers: [
      { id: 'eo1', title: 'Early access to launches', detail: 'First access to every new collection and launch' },
      { id: 'eo2', title: 'Priority customer support', detail: 'Your queries are moved to the front of the support queue' },
      { id: 'eo3', title: 'Birthday & anniversary gifts', detail: `${pts(T.elysian.birthdayPoints)} points on your birthday, ${pts(T.elysian.anniversaryPoints)} on your anniversary` },
      { id: 'eo4', title: 'Premium referral rewards', detail: `+${pct(T.elysian.referralBonusRate)} bonus points on every referral reward you earn` },
      { id: 'eo5', title: 'Customer appreciation', detail: 'Exclusive thank-you privileges, reserved for Elysian members' },
    ],
  };

  return [cocoon, bloom, elysian];
}

/** Levels with the default rules (used before the Admin rules arrive). */
export const TIERS: Tier[] = buildTiers(DEFAULT_RULES);

export const tierIndex = (id: TierId) => TIER_IDS.indexOf(id);

/* ------------------------------------------------------------------ */
/* Eligibility                                                         */
/* ------------------------------------------------------------------ */

export interface Stats {
  spend: number;
  orders: number;
  referrals: number;
  engagement: number;
}

const CRITERIA_KEYS: CriterionKey[] = ['spend', 'orders', 'referrals', 'engagement'];

/** The enabled, non-zero criteria of a level, with the customer's progress on each. */
export function requirementRows(tier: Tier, st: Stats, rules: MembershipRules): RequirementRow[] {
  return CRITERIA_KEYS.filter((k) => rules.eligibility.enabled[k] && tier.criteria[k] > 0).map((k) => {
    const need = tier.criteria[k];
    const have = st[k];
    return { key: k, label: CRITERION_LABEL[k], have, need, met: have >= need, ratio: Math.min(1, have / need), haveText: fmtCriterion(k, have), needText: fmtCriterion(k, need) };
  });
}

export function evaluateTier(tier: Tier, st: Stats, rules: MembershipRules) {
  const rows = requirementRows(tier, st, rules);
  if (!rows.length) return { rows, met: true, progress: 1 };
  const all = rules.eligibility.mode === 'all';
  const met = all ? rows.every((r) => r.met) : rows.some((r) => r.met);
  const progress = all ? rows.reduce((s, r) => s + r.ratio, 0) / rows.length : Math.max(...rows.map((r) => r.ratio));
  return { rows, met, progress };
}

/** One-line, customer-friendly description of what a level needs, e.g. "₹10,000 purchases + 2 completed orders". */
export function describeCriteria(tier: Tier, rules: MembershipRules): string {
  const rows = requirementRows(tier, { spend: 0, orders: 0, referrals: 0, engagement: 0 }, rules);
  if (!rows.length) return 'On joining';
  const word: Record<CriterionKey, (r: RequirementRow) => string> = {
    spend: (r) => `${r.needText} purchases`,
    orders: (r) => `${r.need} completed order${r.need === 1 ? '' : 's'}`,
    referrals: (r) => `${r.need} successful referral${r.need === 1 ? '' : 's'}`,
    engagement: (r) => `${r.need} review${r.need === 1 ? '' : 's'} / feedback`,
  };
  return rows.map((r) => word[r.key](r)).join(rules.eligibility.mode === 'all' ? ' + ' : ' or ');
}

/* ------------------------------------------------------------------ */
/* The engine                                                          */
/* ------------------------------------------------------------------ */

export interface ComputeInput {
  orders: Order[];
  referrals: ReferralInput[];
  isPlus: boolean;
  rules?: MembershipRules;
  redemptions?: RedemptionInput[];
  dateOfBirth?: string;
  specialDates?: SpecialDate[];
  now?: Date;
}

interface Lot {
  date: Date | null;
  expiresAt: Date | null;
  points: number;
  remaining: number;
}

export type LevelStatus = 'active' | 'at_risk' | 'grace' | 'protected';

/** Pure maths: given the customer's activity and the Admin rules, work out level, progress, points and history. */
export function computeMembership(input: ComputeInput) {
  const rules = input.rules ?? DEFAULT_RULES;
  const now = input.now ?? new Date();
  const tiers = buildTiers(rules);
  const windowStart = addMonths(now, -rules.eligibility.windowMonths);

  const dated = input.orders
    .filter(isPaid)
    .map((o) => ({ order: o, date: parseAppDate(o.paidOn) ?? parseAppDate(o.placedOn) }))
    .filter((x): x is { order: Order; date: Date } => !!x.date)
    .sort((a, b) => a.date.getTime() - b.date.getTime());
  const inWindow = dated.filter((x) => x.date.getTime() >= windowStart.getTime());

  // Referral achievements + engagement are counted as they stand today (the app has no dates for them).
  const referralCount = input.referrals.filter((r) => r.status === 'Reward Earned' || (!r.status && r.reward > 0)).length;
  const engagementCount = input.orders.reduce((s, o) => s + (o.review ? 1 : 0) + (o.repFeedback ? 1 : 0) + (o.deliveryFeedback ? 1 : 0), 0);

  const statsOf = (list: typeof dated): Stats => ({
    spend: list.reduce((s, x) => s + x.order.amount, 0),
    orders: list.filter((x) => isCompleted(x.order)).length,
    referrals: referralCount,
    engagement: engagementCount,
  });
  const windowStats = statsOf(inWindow);
  const lifetimeStats = statsOf(dated);

  const highestMet = (st: Stats) => {
    let best = 0;
    tiers.forEach((t, i) => {
      if (i > 0 && evaluateTier(t, st, rules).met) best = i;
    });
    return best;
  };

  /** Date of the order on which running totals first satisfied this level (null for Cocoon). */
  const earnedOnFor = (idx: number, list: typeof dated): Date | null => {
    if (idx === 0) return null;
    let spend = 0;
    let orders = 0;
    for (const x of list) {
      spend += x.order.amount;
      if (isCompleted(x.order)) orders += 1;
      if (evaluateTier(tiers[idx], { spend, orders, referrals: referralCount, engagement: engagementCount }, rules).met) return x.date;
    }
    return list.length ? list[list.length - 1].date : null;
  };

  /* ---- current level: rolling-window qualification, then validity / downgrade rules ---- */
  const windowIdx = highestMet(windowStats);
  const lifeIdx = highestMet(lifetimeStats);
  let idx = windowIdx;
  let status: LevelStatus = 'active';
  let graceEndsOn: Date | null = null;
  let earnedOn = earnedOnFor(windowIdx, inWindow);

  if (lifeIdx > windowIdx && rules.downgrade.policy !== 'immediate') {
    const lifeEarned = earnedOnFor(lifeIdx, dated);
    const lifeValid = lifeEarned ? addMonths(lifeEarned, rules.validity.validityMonths) : null;
    if (rules.downgrade.policy === 'never') {
      idx = lifeIdx;
      earnedOn = lifeEarned;
      status = 'protected';
    } else if (lifeValid) {
      const graceEnd = addDays(lifeValid, rules.downgrade.graceDays);
      if (now.getTime() <= lifeValid.getTime()) {
        idx = lifeIdx;
        earnedOn = lifeEarned;
        status = 'at_risk'; // still valid, but the rolling window no longer supports it
      } else if (now.getTime() <= graceEnd.getTime()) {
        idx = lifeIdx;
        earnedOn = lifeEarned;
        status = 'grace';
        graceEndsOn = graceEnd;
      }
    }
  }

  const current = tiers[idx];
  const next = tiers[idx + 1] ?? null;
  // A 'never downgrade' level has no expiry to show.
  const validUntil = earnedOn && status !== 'protected' ? addMonths(earnedOn, rules.validity.validityMonths) : null;

  /** Requirements to KEEP the current level (shown when the rolling window no longer supports it). */
  const retainRows = idx > 0 && windowIdx < idx ? evaluateTier(current, windowStats, rules).rows : [];
  const renewalDue =
    idx > 0 && !!validUntil && windowIdx < idx && now.getTime() >= addDays(validUntil, -rules.renewal.reminderDays).getTime() && now.getTime() <= validUntil.getTime();

  /* ---- progress to the next level ---- */
  const nextEval = next ? evaluateTier(next, windowStats, rules) : null;
  const progress = nextEval ? nextEval.progress : 1;
  const nextRows = nextEval ? nextEval.rows : [];
  const spendToNext = next && rules.eligibility.enabled.spend ? Math.max(0, next.criteria.spend - windowStats.spend) : 0;

  // Purchase points earn at the current level's multiplier (+ Catterfly Plus bonus) — simple and transparent.
  const rate = current.pointsMultiplier * (input.isPlus ? 1 + rules.earn.plusBonusRate : 1);
  const spb = rules.earn.spendPerPointBlock;
  const orderPoints = (amount: number, mult = rate) => Math.floor((amount / spb) * mult);
  const pointsToNext = Math.floor((spendToNext / spb) * rate);

  /* ---- reward points ledger ---- */
  const expiryMonths = rules.redeem.expiryMonths;
  const earn: MembershipEvent[] = [];

  const welcomeDate = dated.length ? dated[0].date : null;
  earn.push({ id: 'welcome', kind: 'welcome', title: `Joined ${MEMBERSHIP_CONFIG.programmeName}`, detail: `Welcome to ${tiers[0].name.toUpperCase()} – ${tiers[0].tagWord}`, date: welcomeDate, points: rules.earn.welcomePoints });

  const campaigns = rules.earn.campaigns
    .map((c) => ({ c, from: parseIso(c.start), to: parseIso(c.end, true) }))
    .filter((x): x is { c: Campaign; from: Date; to: Date } => !!x.from && !!x.to);

  const levelEvents: MembershipEvent[] = [];
  let run = 0;
  let runOrders = 0;
  let levelNo = 0;
  for (const x of dated) {
    run += x.order.amount;
    if (isCompleted(x.order)) runOrders += 1;
    earn.push({ id: `o-${x.order.id}`, kind: 'order', title: x.order.designName, detail: `Order ${x.order.id} · ${formatRupees(x.order.amount)}`, date: x.date, points: orderPoints(x.order.amount, rate * (x.order.planBenefits?.pointsMultiplier ?? 1)) }); // Signature orders earn the Admin-set multiplier

    for (const { c, from, to } of campaigns) {
      if (x.date >= from && x.date <= to && x.order.amount >= (c.minOrderValue ?? 0) && c.bonusMultiplier > 1) {
        const extra = orderPoints(x.order.amount, rate * (c.bonusMultiplier - 1));
        if (extra > 0) earn.push({ id: `cp-${c.id}-${x.order.id}`, kind: 'campaign', title: c.title, detail: `${c.detail} · Order ${x.order.id}`, date: x.date, points: extra });
      }
    }

    // level milestone: first order after which running lifetime totals satisfy the next level
    while (levelNo + 1 < tiers.length && evaluateTier(tiers[levelNo + 1], { spend: run, orders: runOrders, referrals: referralCount, engagement: engagementCount }, rules).met) {
      levelNo += 1;
      levelEvents.push({ id: `l-${tiers[levelNo].id}`, kind: 'level', title: `Reached ${tiers[levelNo].name.toUpperCase()} – ${tiers[levelNo].tagWord}`, detail: tiers[levelNo].tagline, date: x.date, points: 0 });
    }
  }

  // Birthday & anniversary rewards for this calendar year (credited once the day has arrived).
  const thisYear = now.getFullYear();
  const yearly = (label: string, slash: string | undefined, kind: 'birthday' | 'anniversary', points: number, id: string) => {
    const p = parseSlashDate(slash);
    if (!p || points <= 0) return;
    const d = new Date(thisYear, p.m - 1, p.d);
    if (d.getTime() > now.getTime()) return;
    earn.push({ id, kind, title: label, detail: `${current.name.toUpperCase()} reward`, date: d, points });
  };
  yearly('Birthday reward', input.dateOfBirth, 'birthday', current.birthdayPoints, `bd-${thisYear}`);
  (input.specialDates ?? [])
    .filter((s) => /anniversar/i.test(s.label))
    .forEach((s, i) => yearly(`${s.label} reward`, s.date, 'anniversary', current.anniversaryPoints, `an-${thisYear}-${i}`));

  input.referrals
    .filter((r) => r.reward > 0)
    .forEach((r, i) => {
      const pts = Math.round(r.reward * rules.earn.referralPointsPerRupee * (1 + current.referralBonusRate));
      earn.push({ id: `ref-${i}`, kind: 'referral', title: 'Referral reward', detail: `${r.name} joined and ordered`, date: null, points: pts });
    });

  // lots (FIFO): oldest points are used first and expire first. Undated rewards (referrals) never expire.
  const lots: Lot[] = earn
    .filter((e) => e.points > 0)
    .map((e) => ({ date: e.date, expiresAt: e.date ? addMonths(e.date, expiryMonths) : null, points: e.points, remaining: e.points }));

  const redemptions = [...(input.redemptions ?? [])].sort((a, b) => a.date.getTime() - b.date.getTime());
  const byExpiry = (a: Lot, b: Lot) => (a.expiresAt?.getTime() ?? Infinity) - (b.expiresAt?.getTime() ?? Infinity);
  for (const r of redemptions) {
    let need = r.points;
    for (const lot of [...lots].sort(byExpiry)) {
      if (need <= 0) break;
      if (lot.remaining <= 0) continue;
      if (lot.date && lot.date.getTime() > r.date.getTime()) continue;
      if (lot.expiresAt && lot.expiresAt.getTime() <= r.date.getTime()) continue;
      const take = Math.min(lot.remaining, need);
      lot.remaining -= take;
      need -= take;
    }
  }

  const expiredEvents: MembershipEvent[] = [];
  let pointsExpired = 0;
  let pointsAvailable = 0;
  let expiringSoon = 0;
  let nextExpiry: Date | null = null;
  const soonLimit = addDays(now, 60).getTime();
  lots.forEach((lot, i) => {
    if (lot.remaining <= 0) return;
    if (lot.expiresAt && lot.expiresAt.getTime() <= now.getTime()) {
      pointsExpired += lot.remaining;
      expiredEvents.push({ id: `x-${i}`, kind: 'expire', title: 'Points expired', detail: `Earned on ${lot.date ? formatDate(lot.date) : '—'} · valid ${expiryMonths} months`, date: lot.expiresAt, points: -lot.remaining });
    } else {
      pointsAvailable += lot.remaining;
      if (lot.expiresAt && lot.expiresAt.getTime() <= soonLimit) {
        expiringSoon += lot.remaining;
        if (!nextExpiry || lot.expiresAt < nextExpiry) nextExpiry = lot.expiresAt;
      }
    }
  });

  const pointsEarned = earn.reduce((s, e) => s + e.points, 0);
  const pointsRedeemed = redemptions.reduce((s, r) => s + r.points, 0);
  const pointsBalance = pointsAvailable;
  const pointsValue = Math.floor(pointsBalance / rules.redeem.pointsPerBlock) * rules.redeem.blockValue;
  const sumOf = (...kinds: MembershipEventKind[]) => earn.filter((e) => kinds.includes(e.kind)).reduce((s, e) => s + e.points, 0);
  const breakdown = {
    welcome: sumOf('welcome'),
    orders: sumOf('order'),
    campaigns: sumOf('campaign'),
    referrals: sumOf('referral'),
    birthday: sumOf('birthday', 'anniversary'),
  };

  /* ---- history: newest first; undated rewards, then the welcome entry, at the end ---- */
  const redeemEvents: MembershipEvent[] = redemptions.map((r) => ({ id: `r-${r.id}`, kind: 'redeem', title: 'Points redeemed', detail: r.detail, date: r.date, points: -r.points }));
  const rank = (e: MembershipEvent) => (e.kind === 'level' ? 1 : 0);
  const t = (e: MembershipEvent) => (e.date as Date).getTime();
  const datedAll = [...earn.filter((e) => e.date && e.kind !== 'welcome'), ...levelEvents, ...redeemEvents, ...expiredEvents].sort((a, b) => t(b) - t(a) || rank(b) - rank(a));
  const undated = earn.filter((e) => !e.date && e.kind !== 'welcome');
  const history: MembershipEvent[] = [...datedAll, ...undated, earn[0]];

  return {
    rules,
    tiers,
    tier: current,
    tierIdx: idx,
    nextTier: next,
    status,
    graceEndsOn,
    renewalDue,
    retainRows,
    qualifyingSpend: windowStats.spend,
    stats: windowStats,
    lifetimeSpend: lifetimeStats.spend,
    windowStart,
    earnedOn,
    validUntil,
    progress,
    nextRows,
    spendToNext,
    pointsToNext,
    pointsRate: rate,
    // points
    pointsEarned,
    pointsRedeemed,
    pointsExpired,
    pointsBalance,
    pointsValue,
    expiringSoon,
    nextExpiry,
    breakdown,
    history,
    isPlus: input.isPlus,
  };
}

export type MembershipSummary = ReturnType<typeof computeMembership>;

/** Hook used by the Membership page and the Profile screen. */
export function useMembership(): MembershipSummary {
  const { orders } = useOrders();
  const { history: referrals } = useReferral();
  const { isMember } = useSubscription();
  const { user } = useUser();
  const { rules, redemptions } = useRewards();

  const redemptionInputs = useMemo<RedemptionInput[]>(
    () => redemptions.map((r) => ({ id: r.id, date: new Date(r.at), points: r.points, detail: `${r.title} · code ${r.code}` })),
    [redemptions],
  );

  return useMemo(
    () =>
      computeMembership({
        orders,
        referrals,
        isPlus: isMember,
        rules,
        redemptions: redemptionInputs,
        dateOfBirth: user?.dateOfBirth,
        specialDates: user?.specialDates,
      }),
    [orders, referrals, isMember, rules, redemptionInputs, user?.dateOfBirth, user?.specialDates],
  );
}