// LOCATION: src/contexts/RewardsContext.tsx   (REPLACE the existing file)
// CHANGE: redeemed vouchers can now be USED at checkout — records carry `kind` + `usedAt`, and markUsed() / findVoucher() were added.
// Central reward-points state for the CATTERFLY Membership programme:
//  * the live Admin rules (thresholds, validity, renewal, downgrade, earning, expiry, redeem catalogue)
//  * the customer's redemptions + the vouchers they produced (saved per customer on the device)
// Points EARNED are always derived from real activity (orders, referrals, birthdays, campaigns) in lib/membership.ts,
// so only redemptions need to be stored here.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from './AuthContext';
import { DEFAULT_RULES, RULES_REFRESH_MS, TIER_IDS, fetchAdminRules, mergeRules, type MembershipRules, type RewardItem, type TierId } from '../lib/membershipRules';

const RULES_CACHE_KEY = 'catterfly:membership-rules';
const REDEEM_PREFIX = 'catterfly:rewards:';

export interface RedemptionRecord {
  id: string;
  rewardId: string;
  title: string;
  detail: string;
  points: number;
  /** epoch ms */
  at: number;
  /** voucher / benefit code the customer shows or enters */
  code: string;
  valueRupees?: number;
  /** epoch ms */
  validUntil: number;
  /** what the voucher does at checkout: ₹ off, free delivery, or another benefit (e.g. free alteration — honoured by the team) */
  kind?: 'discount' | 'delivery' | 'other';
  /** epoch ms — set once the voucher has been used on an order */
  usedAt?: number;
}

export type RedeemResult = { ok: true; record: RedemptionRecord } | { ok: false; message: string };

interface RewardsState {
  rules: MembershipRules;
  redemptions: RedemptionRecord[];
  /** Redeems a reward. `balance` / `tierId` are the customer's CURRENT available points and level. */
  redeem: (reward: RewardItem, ctx: { balance: number; tierId: TierId }) => RedeemResult;
  /** Looks up an unused, unexpired voucher by its code (e.g. CFR-7K2M9Q). */
  findVoucher: (code: string) => { ok: true; record: RedemptionRecord } | { ok: false; message: string };
  /** Marks a voucher as used (call after the order is paid). */
  markUsed: (id: string) => void;
}

const RewardsContext = createContext<RewardsState | undefined>(undefined);

const DAY = 24 * 60 * 60 * 1000;
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const makeCode = () => 'CFR-' + Array.from({ length: 6 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');

export function RewardsProvider({ children }: { children: ReactNode }) {
  const { phone } = useAuth();
  const storageKey = `${REDEEM_PREFIX}${phone ?? 'guest'}`;

  const [rules, setRules] = useState<MembershipRules>(DEFAULT_RULES);
  const [redemptions, setRedemptions] = useState<RedemptionRecord[]>([]);
  const [hydratedKey, setHydratedKey] = useState<string | null>(null);

  /* ---- Admin rules: cached copy first, then live; refreshed every few minutes ---- */
  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(RULES_CACHE_KEY)
      .then((raw) => {
        if (!raw || cancelled) return;
        setRules(mergeRules(DEFAULT_RULES, JSON.parse(raw)));
      })
      .catch(() => {});

    const load = () =>
      fetchAdminRules()
        .then((r) => {
          if (!r || cancelled) return;
          setRules(r);
          AsyncStorage.setItem(RULES_CACHE_KEY, JSON.stringify(r)).catch(() => {});
        })
        .catch((e) => console.warn('[membership] could not load Admin rules — using last good copy', e));

    load();
    const t = setInterval(load, RULES_REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, []);

  /* ---- redemptions, saved per customer ---- */
  useEffect(() => {
    let cancelled = false;
    setRedemptions([]);
    AsyncStorage.getItem(storageKey)
      .then((raw) => {
        if (cancelled || !raw) return;
        const list = JSON.parse(raw);
        if (Array.isArray(list)) setRedemptions((prev) => [...list, ...prev.filter((p) => !list.some((l: RedemptionRecord) => l.id === p.id))]);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setHydratedKey(storageKey);
      });
    return () => {
      cancelled = true;
    };
  }, [storageKey]);

  useEffect(() => {
    if (hydratedKey !== storageKey) return; // never overwrite the saved copy before it has been read
    AsyncStorage.setItem(storageKey, JSON.stringify(redemptions)).catch(() => {});
  }, [redemptions, hydratedKey, storageKey]);

  const redeem = useCallback(
    (reward: RewardItem, ctx: { balance: number; tierId: TierId }): RedeemResult => {
      const r = rules.redeem;
      if (reward.minTier && TIER_IDS.indexOf(ctx.tierId) < TIER_IDS.indexOf(reward.minTier)) {
        return { ok: false, message: `This reward is for ${reward.minTier.toUpperCase()} members and above.` };
      }
      if (ctx.balance < r.minRedeemPoints) {
        return { ok: false, message: `You need at least ${r.minRedeemPoints} points to redeem.` };
      }
      if (ctx.balance < reward.pointsCost) {
        return { ok: false, message: `You need ${reward.pointsCost - ctx.balance} more points for this reward.` };
      }
      const now = Date.now();
      const record: RedemptionRecord = {
        id: `rd-${now}-${Math.floor(Math.random() * 1000)}`,
        rewardId: reward.id,
        title: reward.title,
        detail: reward.detail,
        points: reward.pointsCost,
        at: now,
        code: makeCode(),
        valueRupees: reward.valueRupees,
        validUntil: now + reward.validDays * DAY,
        kind: reward.valueRupees ? 'discount' : /deliver/i.test(`${reward.id} ${reward.title}`) ? 'delivery' : 'other',
      };
      setRedemptions((prev) => [record, ...prev]);
      return { ok: true, record };
    },
    [rules],
  );

  const findVoucher = useCallback<RewardsState['findVoucher']>(
    (code) => {
      const c = code.trim().toUpperCase();
      const rec = redemptions.find((r) => r.code === c);
      if (!rec) return { ok: false, message: 'This voucher code was not found in your rewards.' };
      if (rec.usedAt) return { ok: false, message: 'This voucher has already been used.' };
      if (rec.validUntil < Date.now()) return { ok: false, message: 'This voucher has expired.' };
      if (rec.kind === 'other') return { ok: false, message: 'This reward is applied by our team — show the code to your Catterfly representative.' };
      return { ok: true, record: rec };
    },
    [redemptions],
  );

  const markUsed = useCallback((id: string) => {
    setRedemptions((prev) => prev.map((r) => (r.id === id && !r.usedAt ? { ...r, usedAt: Date.now() } : r)));
  }, []);

  const value = useMemo(() => ({ rules, redemptions, redeem, findVoucher, markUsed }), [rules, redemptions, redeem, findVoucher, markUsed]);
  return <RewardsContext.Provider value={value}>{children}</RewardsContext.Provider>;
}

export function useRewards() {
  const ctx = useContext(RewardsContext);
  if (!ctx) throw new Error('useRewards must be used within RewardsProvider');
  return ctx;
}