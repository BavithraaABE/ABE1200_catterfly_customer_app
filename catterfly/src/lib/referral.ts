// LOCATION: src/lib/referral.ts   (NEW FILE)
// Refer & Earn ENGINE (no React in here):
//  * referral code  — built from the CATTERFLY Customer ID, with a check character so typos are caught
//  * link parsing   — invite links / deep links -> referral code
//  * qualification  — "has this friend fulfilled the Admin's condition?"  (nothing is credited until this says 'qualified')
//  * reward maths   — fixed / % of order, capped, from the Admin rules
//  * ledger calls   — Supabase RPCs (supabase/referral_setup.sql). The server re-checks limits + conditions.
import type { Order } from '../types';
import { IS_LIVE_REFERRALS, type ReferralRules, type RewardSpec, type RewardType } from './referralRules';

/* ------------------------------------------------------------------ */
/* Referral code  (CF + 6-digit customer number + check character)     */
/* ------------------------------------------------------------------ */

// Crockford base-32 (no I, L, O, U) so codes are easy to read out and type.
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

function checkChar(digits: string): string {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) sum += (digits.charCodeAt(i) - 48) * (i + 3);
  return ALPHABET[sum % 32];
}

/** 'CF-483920' -> 'CF483920' + check character (e.g. 'CF483920K'). Same Customer ID always gives the same code. */
export function makeReferralCode(customerId: string): string {
  const digits = customerId.replace(/\D/g, '');
  if (digits.length !== 6) return '';
  return `CF${digits}${checkChar(digits)}`;
}

/** Upper-cases, strips spaces/dashes and fixes look-alike characters (O->0, I/L->1). */
export function normalizeCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
}

/** Validates a typed / scanned code. Returns the clean code and the referrer's Customer ID, or null when it is malformed. */
export function parseReferralCode(raw: string): { code: string; customerId: string } | null {
  const c = normalizeCode(raw ?? '');
  const m = /^CF(\d{6})([0-9A-Z])$/.exec(c);
  if (!m || checkChar(m[1]) !== m[2]) return null;
  return { code: c, customerId: `CF-${m[1]}` };
}

/** Pulls the referral code out of an invite link: https://…/invite/CODE · catterfly://invite/CODE · …?ref=CODE */
export function parseReferralLink(url: string): { code: string; customerId: string } | null {
  const m = /(?:^|[/:])invite\/([A-Za-z0-9-]+)/.exec(url) ?? /[?&](?:ref|referral)=([A-Za-z0-9-]+)/.exec(url);
  return m ? parseReferralCode(decodeURIComponent(m[1])) : null;
}

/* ------------------------------------------------------------------ */
/* Reward maths                                                        */
/* ------------------------------------------------------------------ */

const DAY = 24 * 60 * 60 * 1000;
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const makeVoucherCode = (prefix: string) => `${prefix}-` + Array.from({ length: 6 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');

export interface IssuedReward {
  type: RewardType;
  /** points credited (type 'points') */
  points: number;
  /** ₹ value (type 'discount' / 'giftcard') */
  valueRupees: number;
  /** voucher / gift-card code (not for points) */
  code?: string;
  /** epoch ms — voucher / gift card expiry (not for points) */
  validUntil?: number;
}

/** What a reward spec is worth for a given qualifying order. Pure — used on the device and mirrored by ref_reward() in SQL. */
export function computeReward(spec: RewardSpec, orderAmount: number, now = Date.now()): IssuedReward {
  let amount = spec.mode === 'percent' ? (orderAmount * spec.percent) / 100 : spec.type === 'points' ? spec.points : spec.valueRupees;
  if (spec.mode === 'percent' && spec.maxValue > 0) amount = Math.min(amount, spec.maxValue);
  amount = Math.max(0, Math.round(amount));
  if (spec.type === 'points') return { type: 'points', points: amount, valueRupees: 0 };
  return {
    type: spec.type,
    points: 0,
    valueRupees: amount,
    code: makeVoucherCode(spec.type === 'giftcard' ? 'CFG' : 'CFV'),
    validUntil: now + Math.max(1, spec.validDays) * DAY,
  };
}

const rupee = (n: number) => `₹${n.toLocaleString('en-IN')}`;

/** Short human text for a reward, e.g. "200 reward points", "₹250 off a future order", "a ₹300 gift card". */
export function describeReward(spec: RewardSpec): string {
  if (spec.mode === 'percent') {
    const cap = spec.maxValue > 0 ? (spec.type === 'points' ? ` (up to ${spec.maxValue} points)` : ` (up to ${rupee(spec.maxValue)})`) : '';
    const what = spec.type === 'points' ? 'reward points' : spec.type === 'discount' ? 'as a discount' : 'as a gift card';
    return `${spec.percent}% of the first order value in ${what}${cap}`;
  }
  if (spec.type === 'points') return `${spec.points} reward points`;
  if (spec.type === 'discount') return `${rupee(spec.valueRupees)} off a future order`;
  return `a ${rupee(spec.valueRupees)} gift card`;
}

export function describeIssued(r: IssuedReward): string {
  if (r.type === 'points') return `${r.points} reward points`;
  if (r.type === 'discount') return `${rupee(r.valueRupees)} discount voucher`;
  return `${rupee(r.valueRupees)} gift card`;
}

/** The condition the friend has to fulfil, in plain words. `who` = 'you' words it for the friend themselves. */
export function describeCondition(rules: ReferralRules, who: 'friend' | 'you' = 'friend'): string {
  const q = rules.qualify;
  const me = who === 'you';
  if (q.event === 'registration') return me ? 'Verify your mobile number.' : 'Your friend joins with your code and verifies their mobile number.';
  const min = q.minOrderValue > 0 ? ` of ${rupee(q.minOrderValue)} or more` : '';
  const act = q.event === 'first_order_delivered' ? 'place' : 'pay for';
  const tail = q.event === 'first_order_delivered' ? ' and receive the delivery' : '';
  return me
    ? `${act === 'place' ? 'Place' : 'Pay for'} your first order${min}${tail} within ${q.withinDays} days of joining.`
    : `Your friend ${act === 'place' ? 'places' : 'pays for'} their first order${min}${tail ? ' and it is delivered' : ''} within ${q.withinDays} days of joining.`;
}

/* ------------------------------------------------------------------ */
/* Referral records + qualification                                    */
/* ------------------------------------------------------------------ */

export type ReferralStatus = 'pending' | 'qualified' | 'expired' | 'rejected';

export interface ReferralRecord {
  id: string;
  referrerId: string;
  referrerCode: string;
  refereeId: string;
  refereeName: string;
  status: ReferralStatus;
  /** epoch ms */
  linkedAt: number;
  qualifiedAt?: number;
  rejectReason?: string;
  qualifyingOrderId?: string;
  /** null/undefined while pending, or when the referrer's monthly limit was already reached */
  referrerReward?: IssuedReward | null;
  refereeReward?: IssuedReward | null;
  /** Orders the friend already had when the code was linked — they can never qualify the referral (device only) */
  baselineOrderIds?: string[];
}

export type Qualification =
  | { state: 'pending' }
  | { state: 'expired' }
  | { state: 'qualified'; order?: Order };

/**
 * Has the referred friend fulfilled the Admin's condition?  Nothing is rewarded unless this returns 'qualified'.
 * Opening / sharing / even registering through a link is NOT enough unless the Admin chose the 'registration' event.
 */
export function evaluateQualification(
  rec: ReferralRecord,
  orders: Order[],
  rules: ReferralRules,
  ctx: { now?: number; phoneVerified: boolean },
): Qualification {
  if (rec.status !== 'pending') return { state: rec.status === 'qualified' ? 'qualified' : 'expired' };
  const now = ctx.now ?? Date.now();
  const q = rules.qualify;

  if (q.event === 'registration') return ctx.phoneVerified ? { state: 'qualified' } : { state: 'pending' };

  const baseline = new Set(rec.baselineOrderIds ?? []);
  const order = orders.find((o) => {
    if (baseline.has(o.id)) return false; // an order from before the code was linked
    if (o.paymentStatus && o.paymentStatus !== 'paid') return false; // undefined = old order = paid
    if (q.minOrderValue > 0 && o.amount < q.minOrderValue) return false;
    if (o.materialOnly && !q.countMaterialOnly) return false;
    if (q.event === 'first_order_delivered' && o.stage !== 'Delivered') return false;
    return true;
  });
  if (order) return { state: 'qualified', order };
  if (now > rec.linkedAt + q.withinDays * DAY) return { state: 'expired' };
  return { state: 'pending' };
}

/* ------------------------------------------------------------------ */
/* Ledger (Supabase RPC)  — see supabase/referral_setup.sql            */
/* ------------------------------------------------------------------ */

const BASE_URL = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').replace(/\/$/, '');
const ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

export class ReferralError extends Error {
  /** true = the server said no for good (do not retry) · false = network / server trouble (try again later) */
  definitive: boolean;
  constructor(message: string, definitive: boolean) {
    super(message);
    this.definitive = definitive;
  }
}

const SERVER_MESSAGES: Record<string, string> = {
  REFERRAL_DISABLED: 'The referral programme is not active right now.',
  REFERRAL_CODE_INVALID: 'That referral code is not valid.',
  REFERRAL_SELF: 'You cannot use your own referral code.',
  REFERRAL_ALREADY_REFERRED: 'You have already used a referral code.',
  REFERRAL_LIMIT_REACHED: 'This referral code has reached its referral limit.',
};

async function rpc<T>(fn: string, body: Record<string, unknown>): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: { apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ReferralError('No connection. Please try again.', false);
  }
  if (!res.ok) {
    let msg = '';
    try {
      msg = String(((await res.json()) as { message?: string }).message ?? '');
    } catch {
      /* ignore */
    }
    const key = Object.keys(SERVER_MESSAGES).find((k) => msg.includes(k));
    if (key) throw new ReferralError(SERVER_MESSAGES[key], true);
    throw new ReferralError('Something went wrong. Please try again.', res.status < 500 && res.status !== 429 && res.status !== 404 ? true : false);
  }
  return (await res.json()) as T;
}

interface Row {
  id: string;
  referrer_id: string;
  referrer_code: string;
  referee_id: string;
  referee_name: string | null;
  status: ReferralStatus;
  reject_reason: string | null;
  linked_at: string;
  qualified_at: string | null;
  qualifying_order_id: string | null;
  referrer_reward: IssuedReward | null;
  referee_reward: IssuedReward | null;
}

const toRecord = (r: Row): ReferralRecord => ({
  id: r.id,
  referrerId: r.referrer_id,
  referrerCode: r.referrer_code,
  refereeId: r.referee_id,
  refereeName: r.referee_name ?? '',
  status: r.status,
  linkedAt: new Date(r.linked_at).getTime(),
  qualifiedAt: r.qualified_at ? new Date(r.qualified_at).getTime() : undefined,
  rejectReason: r.reject_reason ?? undefined,
  qualifyingOrderId: r.qualifying_order_id ?? undefined,
  referrerReward: r.referrer_reward,
  refereeReward: r.referee_reward,
});

export const ledger = {
  live: IS_LIVE_REFERRALS,

  /** New customer enters / opens a code -> the server links them to the referrer (checks: self-referral, already referred, referrer limit). */
  async register(code: string, refereeId: string, refereeName: string): Promise<ReferralRecord> {
    return toRecord(await rpc<Row>('register_referral', { p_code: code, p_referee_id: refereeId, p_referee_name: refereeName }));
  },

  /** The friend's device reports the order that may qualify; the SERVER re-checks the Admin conditions and issues the rewards. */
  async qualify(referralId: string, refereeId: string, order: { id: string; amount: number; delivered: boolean; materialOnly: boolean } | null): Promise<ReferralRecord> {
    return toRecord(
      await rpc<Row>('qualify_referral', {
        p_referral_id: referralId,
        p_referee_id: refereeId,
        p_order_id: order?.id ?? null,
        p_order_amount: order?.amount ?? 0,
        p_order_delivered: order?.delivered ?? false,
        p_order_material_only: order?.materialOnly ?? false,
      }),
    );
  },

  /** Everything this customer is part of: friends they referred + the referral that brought them in. */
  async mine(customerId: string): Promise<{ outgoing: ReferralRecord[]; incoming: ReferralRecord | null }> {
    const rows = await rpc<Row[]>('my_referrals', { p_customer_id: customerId });
    const records = rows.map(toRecord);
    return { outgoing: records.filter((r) => r.referrerId === customerId), incoming: records.find((r) => r.refereeId === customerId) ?? null };
  },
};

/** "Meena Sundaram" -> "Meena S." (friends' names are shown shortened) */
export function shortName(full: string): string {
  const parts = full.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'A friend';
  return parts.length === 1 ? parts[0] : `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}