// LOCATION: src/lib/referralRules.ts   (NEW FILE)
// CATTERFLY Invite Friends / Refer & Earn — ADMIN-CONFIGURABLE RULES.
// Same pattern as lib/membershipRules.ts: everything the Admin Panel can change lives in ONE JSON object (ReferralRules).
// DEFAULT_REFERRAL_RULES is used until the Admin Panel publishes its own copy; whatever the Admin publishes is deep-merged
// over these defaults, so the Admin only needs to send the values it wants to change.
//
// Backend (same Supabase project as membership_rules — EXPO_PUBLIC_SUPABASE_URL / _ANON_KEY):
//   table  referral_rules   ( id int primary key default 1,  rules jsonb not null,  updated_at timestamptz default now() )
//   row id = 1 holds the published rules; anon role needs SELECT only.   (SQL: supabase/referral_setup.sql)
// If the table / keys are missing or the call fails, the last good copy (cached on device) or the defaults are used.
import { mergeRules } from './membershipRules';

export type RewardType = 'points' | 'discount' | 'giftcard';
export type QualifyEvent = 'registration' | 'first_order_paid' | 'first_order_delivered';

export interface RewardSpec {
  /** points = credited to the Membership reward-points wallet · discount = voucher for a future order · giftcard = gift-card code */
  type: RewardType;
  /** fixed = the amount below · percent = % of the qualifying order value (capped by maxValue) */
  mode: 'fixed' | 'percent';
  /** type 'points', mode 'fixed' */
  points: number;
  /** type 'discount' / 'giftcard', mode 'fixed' (₹) */
  valueRupees: number;
  /** mode 'percent' */
  percent: number;
  /** cap for mode 'percent' (points or ₹ depending on type). 0 = no cap */
  maxValue: number;
  /** discount voucher / gift card stays usable this many days after it is credited */
  validDays: number;
}

export interface ReferralRules {
  /** Master switch for the whole programme */
  enabled: boolean;
  /** Reward for the customer who shared the link */
  referrer: RewardSpec;
  /** Reward for the new customer who joined with the code */
  referee: RewardSpec;
  qualify: {
    /** When does a referral count?  registration = verified sign-up · first_order_paid · first_order_delivered */
    event: QualifyEvent;
    /** Minimum value (₹) of the qualifying order (ignored for 'registration') */
    minOrderValue: number;
    /** The friend must qualify within this many days of joining, otherwise the referral expires */
    withinDays: number;
    /** Do material-only orders (no stitching) count as a qualifying order? */
    countMaterialOnly: boolean;
  };
  limits: {
    /** Max referrals (pending + qualified) one customer may have, lifetime. 0 = unlimited */
    maxReferralsPerCustomer: number;
    /** Max referral rewards one customer can earn in a calendar month. 0 = unlimited */
    maxRewardedPerMonth: number;
    /** A new customer can add a referral code only within this many days of joining */
    linkWindowDays: number;
  };
  redemption: {
    /** Referral vouchers / gift cards: max % of an order that can be paid with them */
    maxPercentOfOrder: number;
    /** …and max ₹ per order. 0 = no ₹ cap */
    maxValuePerOrder: number;
    /** Minimum order value (₹) to use a referral voucher / gift card */
    minOrderValue: number;
  };
}

const POINTS_200: RewardSpec = { type: 'points', mode: 'fixed', points: 200, valueRupees: 0, percent: 0, maxValue: 0, validDays: 90 };

export const DEFAULT_REFERRAL_RULES: ReferralRules = {
  enabled: true,
  referrer: { ...POINTS_200 },
  referee: { ...POINTS_200 },
  qualify: { event: 'first_order_paid', minOrderValue: 999, withinDays: 30, countMaterialOnly: false },
  limits: { maxReferralsPerCustomer: 25, maxRewardedPerMonth: 5, linkWindowDays: 7 },
  redemption: { maxPercentOfOrder: 20, maxValuePerOrder: 500, minOrderValue: 999 },
};

const BASE_URL = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').replace(/\/$/, '');
const ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';
/** true when the Supabase keys are present (Admin rules + the referral ledger are then live) */
export const IS_LIVE_REFERRALS = !!(BASE_URL && ANON_KEY);
export const REFERRAL_RULES_REFRESH_MS = 5 * 60 * 1000;

export { mergeRules };

/** Published Admin rules merged over the defaults. Returns null when the Admin copy can't be reached. */
export async function fetchReferralRules(): Promise<ReferralRules | null> {
  if (!IS_LIVE_REFERRALS) return null;
  const res = await fetch(`${BASE_URL}/rest/v1/referral_rules?select=rules&id=eq.1`, {
    headers: { apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}` },
  });
  if (!res.ok) throw new Error(`referral_rules ${res.status}`);
  const rows = (await res.json()) as { rules?: unknown }[];
  if (!rows.length || !rows[0].rules) return null;
  return mergeRules(DEFAULT_REFERRAL_RULES, rows[0].rules);
}