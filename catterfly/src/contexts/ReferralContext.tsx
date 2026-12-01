// LOCATION: src/contexts/ReferralContext.tsx   (REPLACE the existing file)
// Invite Friends / Refer & Earn state:
//  * this customer's referral code + invite link (built from the Customer ID)
//  * the referral code captured from an invite link / typed at sign-up, and its linking to the referrer
//  * friends this customer referred, and the referral that brought this customer in
//  * qualification: a reward is issued ONLY after the Admin-defined condition is met (never because a link was opened)
//  * the live Admin rules (lib/referralRules.ts, refreshed every few minutes)
//
// `history` keeps the exact shape lib/membership.ts already reads, so referral points flow into the Membership
// reward-points wallet with no change there:  status 'Reward Earned' (+ reward ₹) = successful referral.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from './AuthContext';
import { useUser } from './UserContext';
import { useOrders } from './OrderContext';
import { useNotifications } from './NotificationContext';
import { useRewards } from './RewardsContext';
import { DEFAULT_REFERRAL_RULES, REFERRAL_RULES_REFRESH_MS, fetchReferralRules, mergeRules, type ReferralRules } from '../lib/referralRules';
import { buildReferralLink } from '../lib/referralShare';
import {
  ReferralError,
  computeReward,
  describeIssued,
  evaluateQualification,
  ledger,
  makeReferralCode,
  parseReferralCode,
  shortName,
  type IssuedReward,
  type ReferralRecord,
} from '../lib/referral';

/** Shape read by lib/membership.ts (name, status, reward ₹). Extra statuses are fine — only 'Reward Earned' counts as a successful referral. */
export interface ReferralEntry {
  name: string;
  status: 'Invited' | 'Joined' | 'Reward Earned' | 'Welcome Reward' | 'Expired' | 'Not eligible';
  /** ₹ equivalent of the points credited (Membership converts it back to points and adds the level bonus). 0 until qualified / for vouchers. */
  reward: number;
}

export interface ReferralVoucher {
  id: string;
  type: 'discount' | 'giftcard';
  valueRupees: number;
  code: string;
  validUntil: number;
  expired: boolean;
  /** 'referrer' = earned for a friend you referred · 'referee' = your welcome reward */
  source: 'referrer' | 'referee';
}

type LinkResult = { ok: boolean; message: string; /** false = temporary problem, the code is kept and retried */ definitive: boolean };

interface Stored {
  firstSeenAt: number;
  referredBy: ReferralRecord | null;
  referrals: ReferralRecord[];
  /** referral ids whose "reward credited" notification has already been shown */
  notified: string[];
}

const EMPTY: Stored = { firstSeenAt: 0, referredBy: null, referrals: [], notified: [] };

interface ReferralState {
  /** this customer's unique referral code, e.g. CF483920K ('' until logged in) */
  code: string;
  /** invitation link to share */
  link: string;
  rules: ReferralRules;
  /** friends this customer referred (newest first) */
  referrals: ReferralRecord[];
  /** the referral that brought this customer in, if any */
  referredBy: ReferralRecord | null;
  /** membership-compatible list (friends referred + this customer's own welcome reward) */
  history: ReferralEntry[];
  vouchers: ReferralVoucher[];
  /** reward points credited through referrals (before the Membership level bonus) */
  pointsEarned: number;
  qualifiedCount: number;
  /** code captured from an invite link or the sign-up form, waiting to be linked once the customer is logged in */
  pendingCode: string | null;
  setPendingCode: (code: string | null) => void;
  /** can this customer still add a friend's code? */
  canAddCode: boolean;
  /** links the customer to a referrer. Never rewards by itself — the reward comes after qualification. */
  applyCode: (raw: string) => Promise<LinkResult>;
  refresh: () => Promise<void>;
  refreshing: boolean;
}

const ReferralContext = createContext<ReferralState | undefined>(undefined);

const DAY = 24 * 60 * 60 * 1000;
const PENDING_KEY = 'catterfly:referral:pending';
const RULES_CACHE_KEY = 'catterfly:referral-rules';
const storeKey = (customerId: string) => `catterfly:referral:${customerId}`;

export function ReferralProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, phone } = useAuth();
  const { user } = useUser();
  const { orders } = useOrders();
  const { addNotification } = useNotifications();
  const { rules: membershipRules } = useRewards();

  const customerId = isAuthenticated ? user?.customerId ?? '' : '';
  const code = useMemo(() => (customerId ? makeReferralCode(customerId) : ''), [customerId]);
  const link = useMemo(() => (code ? buildReferralLink(code) : ''), [code]);

  const [rules, setRules] = useState<ReferralRules>(DEFAULT_REFERRAL_RULES);
  const [pendingCode, setPendingCodeState] = useState<string | null>(null);
  const [store, setStore] = useState<Stored>(EMPTY);
  const [hydratedFor, setHydratedFor] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const storeRef = useRef(store);
  storeRef.current = store;
  const ordersRef = useRef(orders);
  ordersRef.current = orders;
  const busy = useRef({ linking: false, qualifying: false });

  /* ---- Admin rules: cached copy first, then live; refreshed every few minutes ---- */
  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(RULES_CACHE_KEY)
      .then((raw) => {
        if (raw && !cancelled) setRules(mergeRules(DEFAULT_REFERRAL_RULES, JSON.parse(raw)));
      })
      .catch(() => {});
    const load = () =>
      fetchReferralRules()
        .then((r) => {
          if (!r || cancelled) return;
          setRules(r);
          AsyncStorage.setItem(RULES_CACHE_KEY, JSON.stringify(r)).catch(() => {});
        })
        .catch((e) => console.warn('[referral] could not load Admin rules — using last good copy', e));
    load();
    const timer = setInterval(load, REFERRAL_RULES_REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  /* ---- code captured from a link / the sign-up form (survives app restarts until it is linked) ---- */
  useEffect(() => {
    AsyncStorage.getItem(PENDING_KEY)
      .then((raw) => {
        const parsed = raw ? parseReferralCode(raw) : null;
        if (parsed) setPendingCodeState((prev) => prev ?? parsed.code);
      })
      .catch(() => {});
  }, []);

  const setPendingCode = useCallback((raw: string | null) => {
    const parsed = raw ? parseReferralCode(raw) : null;
    setPendingCodeState(parsed?.code ?? null);
    if (parsed) AsyncStorage.setItem(PENDING_KEY, parsed.code).catch(() => {});
    else AsyncStorage.removeItem(PENDING_KEY).catch(() => {});
  }, []);

  /* ---- this customer's referral data, saved per Customer ID ---- */
  useEffect(() => {
    let cancelled = false;
    setHydratedFor(null);
    if (!customerId) {
      setStore(EMPTY);
      return;
    }
    AsyncStorage.getItem(storeKey(customerId))
      .then((raw) => {
        const saved = raw ? (JSON.parse(raw) as Partial<Stored>) : null;
        if (cancelled) return;
        setStore({
          firstSeenAt: saved?.firstSeenAt || Date.now(), // first time this customer is seen on this device
          referredBy: saved?.referredBy ?? null,
          referrals: saved?.referrals ?? [],
          notified: saved?.notified ?? [],
        });
      })
      .catch(() => {
        if (!cancelled) setStore({ ...EMPTY, firstSeenAt: Date.now() });
      })
      .finally(() => {
        if (!cancelled) setHydratedFor(customerId);
      });
    return () => {
      cancelled = true;
    };
  }, [customerId]);

  useEffect(() => {
    if (!customerId || hydratedFor !== customerId) return; // never overwrite the saved copy before it has been read
    AsyncStorage.setItem(storeKey(customerId), JSON.stringify(store)).catch(() => {});
  }, [store, hydratedFor, customerId]);

  const ready = !!customerId && hydratedFor === customerId;

  /* ---- link this customer to a referrer (no reward yet) ---- */
  const applyCode = useCallback(
    async (raw: string): Promise<LinkResult> => {
      const parsed = parseReferralCode(raw);
      if (!parsed) return { ok: false, message: 'That referral code is not valid. Please check and try again.', definitive: true };
      if (!rules.enabled) return { ok: false, message: 'The referral programme is not active right now.', definitive: true };
      if (!ready) return { ok: false, message: 'Please log in first.', definitive: false };
      const cur = storeRef.current;
      if (parsed.code === code) return { ok: false, message: 'You cannot use your own referral code.', definitive: true };
      if (cur.referredBy) return { ok: false, message: 'You have already used a referral code.', definitive: true };
      if (rules.limits.linkWindowDays > 0 && Date.now() - cur.firstSeenAt > rules.limits.linkWindowDays * DAY) {
        return { ok: false, message: `Referral codes can only be added within ${rules.limits.linkWindowDays} days of joining.`, definitive: true };
      }

      const baselineOrderIds = ordersRef.current.map((o) => o.id);
      let record: ReferralRecord;
      try {
        if (ledger.live) {
          record = { ...(await ledger.register(parsed.code, customerId, user?.name ?? '')), baselineOrderIds };
        } else {
          // Device-only mode (no Supabase keys): the link is stored here, but the referrer's phone cannot see it.
          record = {
            id: `local-${Date.now()}`,
            referrerId: parsed.customerId,
            referrerCode: parsed.code,
            refereeId: customerId,
            refereeName: user?.name ?? '',
            status: 'pending',
            linkedAt: Date.now(),
            baselineOrderIds,
          };
        }
      } catch (e) {
        const err = e as ReferralError;
        return { ok: false, message: err.message || 'Something went wrong. Please try again.', definitive: !!err.definitive };
      }
      setStore((p) => ({ ...p, referredBy: record }));
      addNotification({ title: 'Referral code applied', body: 'Your friend\'s code is linked. Your reward is credited after you complete the qualifying step — see Refer & Earn.', type: 'offer', link: '/referral' });
      return { ok: true, message: 'Referral code applied.', definitive: true };
    },
    [rules, ready, code, customerId, user?.name, addNotification],
  );

  // A code that arrived before login is linked as soon as the customer is logged in.
  useEffect(() => {
    if (!pendingCode || !ready || busy.current.linking) return;
    if (store.referredBy) {
      setPendingCode(null); // already referred — the extra code is simply dropped
      return;
    }
    busy.current.linking = true;
    applyCode(pendingCode)
      .then((res) => {
        if (res.definitive) setPendingCode(null); // linked, or refused for good; temporary errors keep it for the next try
      })
      .finally(() => {
        busy.current.linking = false;
      });
  }, [pendingCode, ready, store.referredBy, applyCode, setPendingCode]);

  /* ---- qualification: reward only once the Admin's condition is fulfilled and verified ---- */
  const link_ = store.referredBy;
  useEffect(() => {
    if (!ready || !link_ || link_.status !== 'pending' || busy.current.qualifying) return;
    const phoneVerified = !!phone && /^\d{10}$/.test(phone);
    const result = evaluateQualification(link_, orders, rules, { phoneVerified });
    if (result.state === 'pending') return;

    busy.current.qualifying = true;
    (async () => {
      let updated: ReferralRecord = link_;
      try {
        if (result.state === 'expired') {
          updated = { ...link_, status: 'expired' };
          if (ledger.live) updated = { ...(await ledger.qualify(link_.id, customerId, null)), baselineOrderIds: link_.baselineOrderIds };
        } else {
          const o = result.order;
          if (ledger.live) {
            // the SERVER re-checks the conditions and issues the rewards
            updated = {
              ...(await ledger.qualify(link_.id, customerId, o ? { id: o.id, amount: o.amount, delivered: o.stage === 'Delivered', materialOnly: !!o.materialOnly } : null)),
              baselineOrderIds: link_.baselineOrderIds,
            };
          } else {
            const amount = o?.amount ?? 0;
            updated = {
              ...link_,
              status: 'qualified',
              qualifiedAt: Date.now(),
              qualifyingOrderId: o?.id,
              refereeReward: computeReward(rules.referee, amount),
              referrerReward: computeReward(rules.referrer, amount),
            };
          }
        }
      } catch (e) {
        const err = e as ReferralError;
        if (!err.definitive) return; // temporary — tried again on the next change / refresh
        updated = { ...link_, status: 'rejected', rejectReason: err.message };
      } finally {
        busy.current.qualifying = false;
      }
      // the server did not accept it yet (e.g. clock difference) — leave it pending and look again on the next change / refresh
      if (updated.status === 'pending') return;
      if (updated.status === 'qualified' && updated.refereeReward) {
        addNotification({ title: 'Referral reward credited', body: `You earned ${describeIssued(updated.refereeReward)} for joining through a friend's invitation.`, type: 'offer', link: '/referral' });
      }
      setStore((p) => ({ ...p, referredBy: updated }));
    })();
  }, [ready, link_, orders, rules, phone, customerId, addNotification]);

  /* ---- referrer side: pull friends' progress from the ledger ---- */
  const refresh = useCallback(async () => {
    if (!ledger.live || !customerId || hydratedFor !== customerId) return;
    setRefreshing(true);
    try {
      const { outgoing, incoming } = await ledger.mine(customerId);
      const cur = storeRef.current;
      const fresh = outgoing.filter((r) => r.status === 'qualified' && r.referrerReward && !cur.notified.includes(r.id));
      fresh.forEach((r) =>
        addNotification({ title: 'Referral reward credited', body: `${shortName(r.refereeName)} qualified — you earned ${describeIssued(r.referrerReward as IssuedReward)}.`, type: 'offer', link: '/referral' }),
      );
      setStore((p) => ({
        ...p,
        referrals: outgoing,
        // keep the device-only baseline; take status + rewards from the server
        referredBy: incoming ? { ...incoming, baselineOrderIds: p.referredBy?.baselineOrderIds } : p.referredBy,
        notified: fresh.length ? [...p.notified, ...fresh.map((r) => r.id)] : p.notified,
      }));
    } catch (e) {
      console.warn('[referral] could not refresh', e);
    } finally {
      setRefreshing(false);
    }
  }, [customerId, hydratedFor, addNotification]);

  useEffect(() => {
    if (!ready) return;
    void refresh();
    const timer = setInterval(() => void refresh(), REFERRAL_RULES_REFRESH_MS);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') void refresh();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [ready, refresh]);

  /* ---- derived values ---- */
  const pointsPerRupee = membershipRules.earn.referralPointsPerRupee > 0 ? membershipRules.earn.referralPointsPerRupee : 1;
  const toRupees = (pts: number) => pts / pointsPerRupee;

  const history = useMemo<ReferralEntry[]>(() => {
    const out: ReferralEntry[] = store.referrals.map((r) => {
      const paid = r.status === 'qualified' && !!r.referrerReward;
      return {
        name: shortName(r.refereeName),
        status: paid ? 'Reward Earned' : r.status === 'pending' ? 'Joined' : r.status === 'expired' ? 'Expired' : 'Not eligible',
        reward: paid && r.referrerReward?.type === 'points' ? toRupees(r.referrerReward.points) : 0,
      };
    });
    const mine = store.referredBy;
    if (mine?.status === 'qualified' && mine.refereeReward?.type === 'points' && mine.refereeReward.points > 0) {
      // the friend's own welcome reward — 'Welcome Reward' is NOT counted as a successful referral by Membership
      out.push({ name: 'Welcome bonus', status: 'Welcome Reward', reward: toRupees(mine.refereeReward.points) });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store.referrals, store.referredBy, pointsPerRupee]);

  const { vouchers, pointsEarned, qualifiedCount } = useMemo(() => {
    const list: ReferralVoucher[] = [];
    let pts = 0;
    let qualified = 0;
    const take = (r: IssuedReward | null | undefined, id: string, source: ReferralVoucher['source']) => {
      if (!r) return;
      if (r.type === 'points') pts += r.points;
      else if (r.code && r.validUntil) list.push({ id: `${id}-${source}`, type: r.type, valueRupees: r.valueRupees, code: r.code, validUntil: r.validUntil, expired: r.validUntil < Date.now(), source });
    };
    store.referrals.forEach((r) => {
      if (r.status !== 'qualified') return;
      if (r.referrerReward) qualified++;
      take(r.referrerReward, r.id, 'referrer');
    });
    if (store.referredBy?.status === 'qualified') take(store.referredBy.refereeReward, store.referredBy.id, 'referee');
    return { vouchers: list, pointsEarned: pts, qualifiedCount: qualified };
  }, [store.referrals, store.referredBy]);

  const canAddCode = ready && rules.enabled && !store.referredBy && (rules.limits.linkWindowDays <= 0 || Date.now() - store.firstSeenAt <= rules.limits.linkWindowDays * DAY);

  const value = useMemo<ReferralState>(
    () => ({
      code,
      link,
      rules,
      referrals: store.referrals,
      referredBy: store.referredBy,
      history,
      vouchers,
      pointsEarned,
      qualifiedCount,
      pendingCode,
      setPendingCode,
      canAddCode,
      applyCode,
      refresh,
      refreshing,
    }),
    [code, link, rules, store.referrals, store.referredBy, history, vouchers, pointsEarned, qualifiedCount, pendingCode, setPendingCode, canAddCode, applyCode, refresh, refreshing],
  );

  return <ReferralContext.Provider value={value}>{children}</ReferralContext.Provider>;
}

export function useReferral() {
  const ctx = useContext(ReferralContext);
  if (!ctx) throw new Error('useReferral must be used within ReferralProvider');
  return ctx;
}