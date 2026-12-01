// LOCATION: src/lib/membershipRules.ts   (NEW FILE)
// CATTERFLY Membership — ADMIN-CONFIGURABLE RULES.
// Everything the Admin Panel can change lives in one JSON-friendly object (MembershipRules): level criteria, validity,
// renewal, downgrade, point earning, expiry and the redeem catalogue. DEFAULT_RULES is what the app uses until the
// Admin Panel publishes its own copy; whatever the Admin publishes is deep-merged over these defaults, so the Admin only
// needs to send the values it wants to change.
//
// Backend (same Supabase project as the material catalogue — EXPO_PUBLIC_SUPABASE_URL / _ANON_KEY):
//   table  membership_rules   ( id int primary key default 1,  rules jsonb not null,  updated_at timestamptz default now() )
//   row id = 1 holds the published rules; anon role needs SELECT only.
// If the table / keys are missing or the call fails, the last good copy (cached on device) or DEFAULT_RULES is used.

export type TierId = 'cocoon' | 'bloom' | 'elysian';
export const TIER_IDS: TierId[] = ['cocoon', 'bloom', 'elysian'];

export type CriterionKey = 'spend' | 'orders' | 'referrals' | 'engagement';

export interface TierCriteria {
  /** Qualifying purchase value (₹) inside the rolling window */
  spend: number;
  /** Completed (delivered + paid) orders inside the rolling window */
  orders: number;
  /** Successful referrals (friend joined and ordered) */
  referrals: number;
  /** Loyalty & engagement: reviews and feedback the customer has shared */
  engagement: number;
}

export interface TierRule {
  criteria: TierCriteria;
  /** Points earned per ₹10 spent */
  pointsMultiplier: number;
  /** Extra bonus on referral points (0.25 = +25%) */
  referralBonusRate: number;
  /** Member discount on custom stitching (%) — 0 = none */
  memberDiscountPercent: number;
  /** Points credited on the customer's birthday / anniversary */
  birthdayPoints: number;
  anniversaryPoints: number;
}

export interface Campaign {
  id: string;
  title: string;
  detail: string;
  /** YYYY-MM-DD, inclusive */
  start: string;
  end: string;
  /** Orders paid inside the dates earn this × the normal points (2 = double points) */
  bonusMultiplier: number;
  minOrderValue?: number;
}

export interface RewardItem {
  id: string;
  title: string;
  detail: string;
  pointsCost: number;
  /** ₹ value for discount vouchers (shown to the customer) */
  valueRupees?: number;
  /** Lowest level allowed to redeem this reward */
  minTier?: TierId;
  /** Voucher / benefit is usable for this many days after redeeming */
  validDays: number;
}

export interface MembershipRules {
  eligibility: {
    /** 'all' = every enabled criterion must be met; 'any' = meeting one is enough */
    mode: 'all' | 'any';
    /** Rolling window (months) used for spend and order counts */
    windowMonths: number;
    /** Admin can switch any criterion off */
    enabled: Record<CriterionKey, boolean>;
  };
  validity: {
    /** A level stays valid for N months from the order that earned / renewed it */
    validityMonths: number;
  };
  renewal: {
    /** Customers who no longer meet their level's criteria are reminded this many days before it expires */
    reminderDays: number;
  };
  downgrade: {
    /** 'at_expiry' = keep the level until validity (+grace) ends, then drop to what the rolling window supports
     *  'immediate' = level always follows the rolling window;  'never' = a level, once earned, is never lost */
    policy: 'at_expiry' | 'immediate' | 'never';
    graceDays: number;
  };
  earn: {
    spendPerPointBlock: number;
    welcomePoints: number;
    referralPointsPerRupee: number;
    /** Catterfly Plus members earn this much extra on purchase points (0.25 = +25%) */
    plusBonusRate: number;
    campaigns: Campaign[];
  };
  redeem: {
    pointsPerBlock: number;
    blockValue: number;
    minRedeemPoints: number;
    /** Points expire N months after they are earned */
    expiryMonths: number;
    rewards: RewardItem[];
  };
  tiers: Record<TierId, TierRule>;
}

export const DEFAULT_RULES: MembershipRules = {
  eligibility: {
    mode: 'all',
    windowMonths: 12,
    enabled: { spend: true, orders: true, referrals: true, engagement: true },
  },
  validity: { validityMonths: 12 },
  renewal: { reminderDays: 30 },
  downgrade: { policy: 'at_expiry', graceDays: 30 },
  earn: {
    spendPerPointBlock: 10,
    welcomePoints: 100,
    referralPointsPerRupee: 1,
    plusBonusRate: 0.25,
    campaigns: [],
  },
  redeem: {
    pointsPerBlock: 100,
    blockValue: 10,
    minRedeemPoints: 500,
    expiryMonths: 24,
    rewards: [
      { id: 'rw50', title: '₹50 off voucher', detail: 'On any custom stitching order', pointsCost: 500, valueRupees: 50, validDays: 90 },
      { id: 'rw100', title: '₹100 off voucher', detail: 'On any custom stitching order', pointsCost: 1000, valueRupees: 100, validDays: 90 },
      { id: 'rw250', title: '₹250 off voucher', detail: 'Bloom & Elysian members', pointsCost: 2500, valueRupees: 250, minTier: 'bloom', validDays: 120 },
      { id: 'rwship', title: 'Free express delivery', detail: 'One order, pan-serviceable areas', pointsCost: 800, validDays: 90 },
      { id: 'rwalter', title: 'Free alteration', detail: 'One alteration within 15 days of delivery', pointsCost: 1500, minTier: 'bloom', validDays: 180 },
    ],
  },
  tiers: {
    cocoon: {
      criteria: { spend: 0, orders: 0, referrals: 0, engagement: 0 },
      pointsMultiplier: 1,
      referralBonusRate: 0,
      memberDiscountPercent: 0,
      birthdayPoints: 100,
      anniversaryPoints: 50,
    },
    bloom: {
      criteria: { spend: 10000, orders: 2, referrals: 0, engagement: 0 },
      pointsMultiplier: 1.5,
      referralBonusRate: 0.25,
      memberDiscountPercent: 7,
      birthdayPoints: 250,
      anniversaryPoints: 150,
    },
    elysian: {
      criteria: { spend: 30000, orders: 5, referrals: 1, engagement: 2 },
      pointsMultiplier: 2,
      referralBonusRate: 0.5,
      memberDiscountPercent: 12,
      birthdayPoints: 500,
      anniversaryPoints: 300,
    },
  },
};

/* ------------------------------------------------------------------ */
/* Merge + load                                                        */
/* ------------------------------------------------------------------ */

const isObj = (v: unknown): v is Record<string, any> => !!v && typeof v === 'object' && !Array.isArray(v);

/** Deep-merges the Admin's (partial) rules over the defaults. Arrays are replaced whole; wrong-typed values are ignored. */
export function mergeRules<T>(base: T, patch: unknown): T {
  if (!isObj(base) || !isObj(patch)) return base;
  const out: Record<string, any> = { ...base };
  for (const k of Object.keys(patch)) {
    const b = (base as Record<string, any>)[k];
    const p = patch[k];
    if (b === undefined || p === undefined || p === null) continue;
    if (isObj(b)) out[k] = mergeRules(b, p);
    else if (Array.isArray(b)) {
      if (Array.isArray(p)) out[k] = p;
    } else if (typeof b === typeof p) out[k] = p;
  }
  return out as T;
}

const BASE_URL = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').replace(/\/$/, '');
const ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';
export const IS_LIVE_RULES = !!(BASE_URL && ANON_KEY);
export const RULES_REFRESH_MS = 5 * 60 * 1000;

/** Published Admin rules merged over the defaults. Returns null when the Admin copy can't be reached. */
export async function fetchAdminRules(): Promise<MembershipRules | null> {
  if (!IS_LIVE_RULES) return null;
  const res = await fetch(`${BASE_URL}/rest/v1/membership_rules?select=rules&id=eq.1`, {
    headers: { apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}` },
  });
  if (!res.ok) throw new Error(`membership_rules ${res.status}`);
  const rows = (await res.json()) as { rules?: unknown }[];
  if (!rows.length || !rows[0].rules) return null;
  return mergeRules(DEFAULT_RULES, rows[0].rules);
}