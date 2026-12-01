// LOCATION: src/contexts/MembershipPlanContext.tsx   (REPLACE the existing file)
// State for CATTERFLY Essentials (free, automatic) and CATTERFLY Signature (paid, 12 months).
// NOT the same as lib/membership.ts (Butterfly Journey loyalty levels Cocoon/Bloom/Elysian).
//
// CHANGES in this version
//  * Prices, limits, reminder days, points multiplier and benefit wording come from the Admin-configured PlanConfig (`config`, `content`).
//  * Every logged-in customer is reported to the backend (syncCustomer) — that enrols them in Essentials server-side and gives Admin
//    live status + benefit-utilisation data. In LIVE mode the server's activation dates and usage win over the device copy.
//  * Limits are ENFORCED: tryUse() checks the allowance and records the use in one step (alterations, design previews, rep bookings).
//    - Essentials: alterations + previews are counted PER ORDER.   Signature: alterations are ONE POOL PER MEMBERSHIP YEAR
//      (a membership renewed early resets the pool each year), previews are PER ORDER.
//    - Design previews happen before the order exists, so they are counted against a draft key and moved onto the real order id
//      by adoptDraftPreviews() when the order is placed.
//  * orderBenefits() tells OrderContext which Signature benefits to stamp on a new order (priority tailoring, points multiplier…).
//  * Expiry + renewal reminders (config.reminderDays, each fires once per term) and an "expired" notice are raised in-app.
// Provider position: inside AuthProvider, UserProvider and NotificationProvider and ABOVE OrderProvider (see AppProviders.tsx).
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from './AuthContext';
import { useUser } from './UserContext';
import { useNotifications } from './NotificationContext';
import {
  DEFAULT_PLAN_CONFIG,
  addMonths,
  buildPlanContent,
  membershipBackend,
  membershipYearStart,
  planDate,
  priceFor,
  sanitizeConfig,
  type BenefitKind,
  type PlanConfig,
  type PlanContent,
  type PlanId,
  type PlanPaymentStatus,
  type PlanStatus,
  type PurchaseResult,
} from '../lib/catterflyPlans';

const KEY_PREFIX = 'catterfly.plan-membership.v1:';
const CONFIG_KEY = 'catterfly.plan-config.v1';

export interface PlanPayment {
  id: string;
  planId: 'signature';
  amount: number;
  status: PlanPaymentStatus;
  methodLabel: string;
  at: number;
  gatewayRef?: string;
  failureReason?: string;
  isIntro?: boolean;
}

export interface UsageEvent {
  id: string;
  kind: BenefitKind;
  orderId?: string;
  at: number;
}

interface Stored {
  activatedAt: number | null;
  expiresAt: number | null;
  introUsed: boolean;
  payments: PlanPayment[];
  usage: UsageEvent[];
  /** reminder keys already shown (e.g. "rem7:1767225600000", "exp:…") so each fires once per term */
  notified: string[];
  /** draft key of the most recent design-preview session, waiting to be attached to an order */
  lastDraft: string | null;
}
const EMPTY: Stored = { activatedAt: null, expiresAt: null, introUsed: false, payments: [], usage: [], notified: [], lastDraft: null };

export type PurchaseOutcome = { status: PlanPaymentStatus; message: string };
export type UseResult = { ok: boolean; left: number; message: string };

/** Signature benefits stamped on an order when it is placed. */
export interface OrderPlanBenefits {
  plan: PlanId;
  pointsMultiplier: number;
  priorityTailoring: boolean;
  priorityRepresentative: boolean;
}

interface PlanState {
  ready: boolean;
  customerId: string;
  /** Admin-configured prices / limits and the wording built from them */
  config: PlanConfig;
  content: PlanContent;
  /** plan whose benefits apply right now (Signature only while active) */
  currentPlan: PlanId;
  status: PlanStatus;
  isSignature: boolean;
  activatedAt: number | null;
  expiresAt: number | null;
  daysLeft: number | null;
  canRenew: boolean;
  payments: PlanPayment[];
  hasPendingPayment: boolean;

  /** price the customer would pay now + how many intro places are open */
  price: { amount: number; isIntro: boolean };
  introSlotsLeft: number;

  /** Runs the purchase. Resolves with the outcome; the membership is only activated on a verified success. */
  purchaseSignature: () => Promise<PurchaseOutcome>;
  /** Re-checks a pending payment with the backend. */
  recheckPending: () => Promise<PurchaseOutcome | null>;

  /* ---- usage / allowance ---- */
  usage: UsageEvent[];
  /** events for ONE order when orderId is given; otherwise events inside the current window (membership year for Signature, all-time otherwise) */
  usedCount: (kind: BenefitKind, orderId?: string) => number;
  alterationLimit: (orderId?: string) => number;
  alterationsLeft: (orderId?: string) => number;
  previewLimit: number;
  previewsLeft: (orderId: string) => number;
  /** Checks the allowance and, if there is some left, records the use. Use this before generating a preview / sending an alteration. */
  tryUse: (kind: BenefitKind, orderId?: string) => UseResult;
  /** @deprecated records without checking — prefer tryUse */
  recordBenefitUsed: (kind: BenefitKind, orderId?: string) => void;
  /** Moves the latest design-preview session's usage onto the placed order. */
  adoptDraftPreviews: (orderId: string) => void;
  /** Free alteration request for a delivered order (checks + records the allowance, tells the backend). */
  requestAlteration: (orderId: string, note: string) => Promise<{ ok: boolean; message: string }>;
  /** Benefits OrderContext stamps on a newly placed order. */
  orderBenefits: () => OrderPlanBenefits;
}

const Ctx = createContext<PlanState | undefined>(undefined);
const DAY = 24 * 60 * 60 * 1000;

function countUsage(usage: UsageEvent[], kind: BenefitKind, orderId: string | undefined, windowStart: number) {
  return usage.filter((u) => u.kind === kind && (orderId !== undefined ? u.orderId === orderId : u.at >= windowStart)).length;
}

export function MembershipPlanProvider({ children }: { children: ReactNode }) {
  const { phone } = useAuth();
  const { user } = useUser();
  const { addNotification } = useNotifications();
  const storageKey = `${KEY_PREFIX}${phone ?? 'guest'}`;

  const [data, setData] = useState<Stored>(EMPTY);
  const [hydratedKey, setHydratedKey] = useState<string | null>(null);
  const [config, setConfig] = useState<PlanConfig>(DEFAULT_PLAN_CONFIG);
  const [introSlotsLeft, setIntroSlotsLeft] = useState<number>(DEFAULT_PLAN_CONFIG.introLimit);
  const [now, setNow] = useState(Date.now());
  const busy = useRef(false);
  const altBusy = useRef(false);
  const dataRef = useRef<Stored>(EMPTY);
  dataRef.current = data;
  const notifyRef = useRef(addNotification);
  notifyRef.current = addNotification;

  /* ---- Admin config: cached copy first, then the live one (refreshed every 30 min) ---- */
  useEffect(() => {
    let fetched = false;
    AsyncStorage.getItem(CONFIG_KEY)
      .then((raw) => {
        if (raw && !fetched) setConfig(sanitizeConfig(JSON.parse(raw)));
      })
      .catch(() => {});
    const load = () =>
      membershipBackend
        .fetchConfig()
        .then((c) => {
          if (!c) return;
          fetched = true;
          const clean = sanitizeConfig(c);
          setConfig(clean);
          AsyncStorage.setItem(CONFIG_KEY, JSON.stringify(clean)).catch(() => {});
        })
        .catch(() => {});
    load();
    const t = setInterval(load, 30 * 60 * 1000);
    return () => clearInterval(t);
  }, []);

  const content = useMemo(() => buildPlanContent(config), [config]);

  /* ---- load this customer's saved membership ---- */
  useEffect(() => {
    let cancelled = false;
    setData(EMPTY);
    AsyncStorage.getItem(storageKey)
      .then((raw) => {
        if (cancelled || !raw) return;
        const j = JSON.parse(raw);
        setData({
          ...EMPTY,
          ...j,
          payments: Array.isArray(j.payments) ? j.payments : [],
          usage: Array.isArray(j.usage) ? j.usage : [],
          notified: Array.isArray(j.notified) ? j.notified : [],
        });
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
    AsyncStorage.setItem(storageKey, JSON.stringify(data)).catch(() => {});
  }, [data, hydratedKey, storageKey]);

  /* ---- LIVE: the server's copy (dates + usage) wins over the device copy — works after reinstall / on another phone ---- */
  useEffect(() => {
    if (hydratedKey !== storageKey || !phone || !membershipBackend.live) return;
    let cancelled = false;
    membershipBackend
      .fetchCustomer(phone)
      .then((srv) => {
        if (cancelled || !srv) return;
        setData((d) => {
          const ids = new Set(d.usage.map((u) => u.id));
          const merged = [...d.usage, ...srv.usage.filter((u) => !ids.has(u.id))].sort((a, b) => b.at - a.at);
          return { ...d, activatedAt: srv.activatedAt, expiresAt: srv.expiresAt, usage: merged };
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [hydratedKey, storageKey, phone]);

  /* ---- open intro-offer places (server-counted when live) + keep "now" fresh so expiry flips without a restart ---- */
  useEffect(() => {
    membershipBackend.introSlotsLeft().then(setIntroSlotsLeft).catch(() => {});
    const t = setInterval(() => setNow(Date.now()), 60 * 1000);
    return () => clearInterval(t);
  }, []);

  /* ---- derived status ---- */
  const hasEverActivated = data.activatedAt != null && data.expiresAt != null;
  const active = hasEverActivated && (data.expiresAt as number) > now;
  const status: PlanStatus = active ? 'Active' : hasEverActivated ? 'Expired' : 'Free';
  const currentPlan: PlanId = active ? 'signature' : 'essentials';
  const daysLeft = active ? Math.max(0, Math.ceil(((data.expiresAt as number) - now) / DAY)) : null;
  const canRenew = status === 'Expired' || (active && daysLeft !== null && daysLeft <= config.renewWindowDays);
  const hasPendingPayment = data.payments.some((p) => p.status === 'pending');
  const price = priceFor(config, introSlotsLeft, data.introUsed);

  /* ---- enrol in Essentials + keep Admin's view current (debounced) ---- */
  useEffect(() => {
    if (hydratedKey !== storageKey || !phone || !user?.customerId) return;
    const t = setTimeout(() => {
      const u = dataRef.current.usage;
      membershipBackend
        .syncCustomer({
          customerKey: phone,
          customerId: user.customerId,
          plan: currentPlan,
          status,
          activatedAt: dataRef.current.activatedAt,
          expiresAt: dataRef.current.expiresAt,
          usage: u,
          totals: {
            alterations: u.filter((x) => x.kind === 'alteration').length,
            previews: u.filter((x) => x.kind === 'preview').length,
            representative: u.filter((x) => x.kind === 'representative').length,
          },
        })
        .catch(() => {});
    }, 1500);
    return () => clearTimeout(t);
  }, [hydratedKey, storageKey, phone, user?.customerId, currentPlan, status, data.activatedAt, data.expiresAt, data.usage]);

  /* ---- expiry / renewal reminders (each fires once per term) ---- */
  useEffect(() => {
    if (hydratedKey !== storageKey || data.expiresAt == null) return;
    const exp = data.expiresAt;
    if (active && daysLeft !== null) {
      const due = config.reminderDays.filter((d) => daysLeft <= d);
      if (!due.length) return;
      const keys = due.map((d) => `rem${d}:${exp}`);
      if (keys.every((k) => data.notified.includes(k))) return;
      notifyRef.current({
        title: daysLeft <= 1 ? 'Signature expires within a day' : `Signature expires in ${daysLeft} days`,
        body: `Your CATTERFLY Signature membership is valid until ${planDate(exp)}. Renew now to keep priority tailoring, priority support and your free alterations.`,
        type: 'system',
        link: '/my-membership',
      });
      setData((d) => ({ ...d, notified: [...d.notified, ...keys.filter((k) => !d.notified.includes(k))] }));
    } else if (status === 'Expired') {
      const key = `exp:${exp}`;
      if (data.notified.includes(key)) return;
      notifyRef.current({
        title: 'Signature membership expired',
        body: 'Your account is back on CATTERFLY Essentials. Renew any time to get your Signature benefits back.',
        type: 'system',
        link: '/my-membership',
      });
      setData((d) => ({ ...d, notified: [...d.notified, key] }));
    }
  }, [hydratedKey, storageKey, active, daysLeft, status, data.expiresAt, data.notified, config.reminderDays]);

  /* ---- applying a backend result ---- */
  const applyResult = useCallback(
    (res: PurchaseResult, amount: number, isIntro: boolean): PurchaseOutcome => {
      const record: PlanPayment = {
        id: res.paymentId,
        planId: 'signature',
        amount,
        status: res.status,
        methodLabel: res.methodLabel,
        at: Date.now(),
        gatewayRef: res.gatewayRef,
        failureReason: res.failureReason,
        isIntro,
      };

      if (res.status === 'success') {
        if (res.activatedAt == null || res.expiresAt == null) {
          // success without verified dates = do NOT activate
          setData((d) => ({ ...d, payments: [{ ...record, status: 'pending' }, ...d.payments.filter((p) => p.id !== res.paymentId)] }));
          return { status: 'pending', message: 'We are still confirming your payment. Your membership will be activated as soon as it is verified.' };
        }
        setData((d) => {
          const stillActive = d.expiresAt != null && d.expiresAt > Date.now();
          // live: the server owns the dates. demo: renewing early extends from the current expiry.
          const expiresAt = !membershipBackend.live && stillActive ? addMonths(d.expiresAt as number, config.validityMonths) : (res.expiresAt as number);
          const activatedAt = stillActive && d.activatedAt ? d.activatedAt : (res.activatedAt as number);
          return {
            ...d,
            activatedAt,
            expiresAt,
            introUsed: d.introUsed || isIntro,
            payments: [record, ...d.payments.filter((p) => p.id !== res.paymentId)],
          };
        });
        if (isIntro) setIntroSlotsLeft((n) => Math.max(0, n - 1));
        const until = planDate(res.expiresAt);
        addNotification({
          title: 'CATTERFLY Signature activated',
          body: `Welcome to CATTERFLY Signature. Your membership is active from ${planDate(res.activatedAt)} until ${until}.`,
          type: 'system',
          link: '/my-membership',
        });
        return { status: 'success', message: `Your CATTERFLY Signature membership is active until ${until}.` };
      }

      setData((d) => ({ ...d, payments: [record, ...d.payments.filter((p) => p.id !== res.paymentId)] }));
      if (res.status === 'pending') {
        addNotification({
          title: 'Membership payment pending',
          body: 'Your Signature membership will be activated once the payment is confirmed.',
          type: 'system',
          link: '/my-membership',
        });
        return { status: 'pending', message: 'Your payment is pending. Signature is not active yet — it will be activated once the payment is confirmed.' };
      }
      return { status: 'failed', message: res.failureReason ? `${res.failureReason} You have not been charged for Signature.` : 'The payment failed. Signature has not been activated.' };
    },
    [addNotification, config.validityMonths],
  );

  const purchaseSignature = useCallback(async (): Promise<PurchaseOutcome> => {
    if (busy.current) return { status: 'pending', message: 'A payment is already in progress.' };
    if (hasPendingPayment) return { status: 'pending', message: 'You already have a pending membership payment. Please wait for it to be confirmed.' };
    if (active && !canRenew) return { status: 'success', message: 'Your Signature membership is already active.' };
    busy.current = true;
    const { amount, isIntro } = price;
    try {
      const res = await membershipBackend.purchase({ customerKey: phone ?? 'guest', customerId: user?.customerId ?? '', amount, isIntro });
      return applyResult(res, amount, isIntro);
    } catch (e) {
      return { status: 'failed', message: e instanceof Error ? e.message : 'The payment could not be completed. Please try again.' };
    } finally {
      busy.current = false;
    }
  }, [active, canRenew, hasPendingPayment, price, phone, user?.customerId, applyResult]);

  const recheckPending = useCallback(async (): Promise<PurchaseOutcome | null> => {
    const p = data.payments.find((x) => x.status === 'pending');
    if (!p || busy.current) return null;
    busy.current = true;
    try {
      const res = await membershipBackend.checkPayment(phone ?? 'guest', p.id);
      return applyResult(res, p.amount, !!p.isIntro);
    } catch (e) {
      return { status: 'pending', message: e instanceof Error ? e.message : 'Could not check the payment status. Please try again.' };
    } finally {
      busy.current = false;
    }
  }, [data.payments, phone, applyResult]);

  /* ---- usage / allowance ---- */
  // Signature alteration pool = the CURRENT membership year; Essentials = per order (no window).
  const windowStart = active ? membershipYearStart(data.activatedAt as number, now) : 0;

  const usedCount = useCallback((kind: BenefitKind, orderId?: string) => countUsage(data.usage, kind, orderId, windowStart), [data.usage, windowStart]);

  const alterationLimit = useCallback(
    (_orderId?: string) => (active ? config.signatureAlterationsPerYear : config.essentialsAlterationsPerOrder),
    [active, config.signatureAlterationsPerYear, config.essentialsAlterationsPerOrder],
  );
  const alterationsLeft = useCallback(
    (orderId?: string) => Math.max(0, alterationLimit(orderId) - (active ? usedCount('alteration') : usedCount('alteration', orderId ?? '__none__'))),
    [active, alterationLimit, usedCount],
  );
  const previewLimit = active ? config.signaturePreviewsPerOrder : config.essentialsPreviewsPerOrder;
  const previewsLeft = useCallback((orderId: string) => Math.max(0, previewLimit - usedCount('preview', orderId)), [previewLimit, usedCount]);

  /** allowance left right now, computed from the LATEST data (safe against rapid double taps) */
  const leftFor = useCallback(
    (kind: BenefitKind, orderId?: string): number => {
      const u = dataRef.current.usage;
      if (kind === 'alteration') {
        return Math.max(0, alterationLimit() - (active ? countUsage(u, 'alteration', undefined, windowStart) : countUsage(u, 'alteration', orderId ?? '__none__', 0)));
      }
      if (kind === 'preview') return Math.max(0, previewLimit - countUsage(u, 'preview', orderId ?? '__none__', 0));
      return Number.POSITIVE_INFINITY; // representative bookings are not capped
    },
    [active, alterationLimit, previewLimit, windowStart],
  );

  const record = useCallback((kind: BenefitKind, orderId?: string) => {
    const d = dataRef.current;
    const ev: UsageEvent = { id: `u${Date.now()}${d.usage.length}`, kind, orderId, at: Date.now() };
    const next: Stored = { ...d, usage: [ev, ...d.usage], lastDraft: kind === 'preview' && orderId?.startsWith('DRAFT-') ? orderId : d.lastDraft };
    dataRef.current = next;
    setData(next);
  }, []);

  const tryUse = useCallback(
    (kind: BenefitKind, orderId?: string): UseResult => {
      if (kind === 'alteration' && !orderId) return { ok: false, left: 0, message: 'Choose the order this alteration is for.' };
      const left = leftFor(kind, orderId);
      if (left <= 0) {
        const hint = active ? '' : ` Upgrade to Signature for ${config.signatureAlterationsPerYear} free alterations a year and ${config.signaturePreviewsPerOrder} previews per order.`;
        const message =
          kind === 'alteration'
            ? active
              ? `You have used all ${alterationLimit()} free alterations for this membership year.`
              : `You have used all ${alterationLimit()} free alterations for this order.${hint}`
            : `You have used all ${previewLimit} design previews for this order.${active ? '' : hint}`;
        return { ok: false, left: 0, message };
      }
      record(kind, orderId);
      return { ok: true, left: Number.isFinite(left) ? left - 1 : left, message: 'Recorded.' };
    },
    [leftFor, record, active, alterationLimit, previewLimit, config.signatureAlterationsPerYear, config.signaturePreviewsPerOrder],
  );

  const recordBenefitUsed = useCallback((kind: BenefitKind, orderId?: string) => record(kind, orderId), [record]);

  const adoptDraftPreviews = useCallback((orderId: string) => {
    const d = dataRef.current;
    const draft = d.lastDraft;
    if (!draft) return;
    const next: Stored = { ...d, lastDraft: null, usage: d.usage.map((u) => (u.orderId === draft ? { ...u, orderId } : u)) };
    dataRef.current = next;
    setData(next);
  }, []);

  const requestAlteration = useCallback(
    async (orderId: string, note: string) => {
      if (altBusy.current) return { ok: false, message: 'Your request is already being sent.' };
      if (leftFor('alteration', orderId) <= 0) {
        return {
          ok: false,
          message: active
            ? `You have used all ${alterationLimit()} free alterations for this membership year.`
            : `You have used all ${alterationLimit()} free alterations for this order. Upgrade to Signature for ${config.signatureAlterationsPerYear} a year.`,
        };
      }
      altBusy.current = true;
      try {
        const res = await membershipBackend.requestAlteration({ customerKey: phone ?? 'guest', orderId, note });
        if (!res.ok) return res;
        record('alteration', orderId);
        notifyRef.current({ title: 'Alteration request received', body: `Your free alteration request for order #${orderId} has been received. Our team will contact you shortly.`, type: 'system', link: '/my-membership' });
        return res;
      } catch {
        return { ok: false, message: 'The alteration request could not be sent. Please try again.' };
      } finally {
        altBusy.current = false;
      }
    },
    [active, alterationLimit, config.signatureAlterationsPerYear, leftFor, phone, record],
  );

  const orderBenefits = useCallback(
    (): OrderPlanBenefits => ({
      plan: currentPlan,
      pointsMultiplier: active ? Math.max(1, config.signaturePointsMultiplier) : 1,
      priorityTailoring: active,
      priorityRepresentative: active,
    }),
    [currentPlan, active, config.signaturePointsMultiplier],
  );

  const value = useMemo<PlanState>(
    () => ({
      ready: hydratedKey === storageKey,
      customerId: user?.customerId ?? '',
      config,
      content,
      currentPlan,
      status,
      isSignature: active,
      activatedAt: data.activatedAt,
      expiresAt: data.expiresAt,
      daysLeft,
      canRenew,
      payments: data.payments,
      hasPendingPayment,
      price,
      introSlotsLeft,
      purchaseSignature,
      recheckPending,
      usage: data.usage,
      usedCount,
      alterationLimit,
      alterationsLeft,
      previewLimit,
      previewsLeft,
      tryUse,
      recordBenefitUsed,
      adoptDraftPreviews,
      requestAlteration,
      orderBenefits,
    }),
    [hydratedKey, storageKey, user?.customerId, config, content, currentPlan, status, active, data, daysLeft, canRenew, hasPendingPayment, price, introSlotsLeft, purchaseSignature, recheckPending, usedCount, alterationLimit, alterationsLeft, previewLimit, previewsLeft, tryUse, recordBenefitUsed, adoptDraftPreviews, requestAlteration, orderBenefits],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePlanMembership() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('usePlanMembership must be used within MembershipPlanProvider');
  return ctx;
}