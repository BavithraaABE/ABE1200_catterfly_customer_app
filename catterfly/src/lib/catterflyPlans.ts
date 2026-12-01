// LOCATION: src/lib/catterflyPlans.ts   (REPLACE the existing file)
// CHANGE: plan fees, allowances, validity, reminder days, Signature points multiplier and benefit wording are now an ADMIN-CONFIGURABLE
//         PlanConfig (fetched from the backend, cached on the device, defaults below). New backend calls: fetchConfig, syncCustomer
//         (enrols every customer in Essentials + reports status/usage to Admin), fetchCustomer, requestAlteration.
//
// TWO MODES (same pattern as lib/paymentGateway.ts)
//  * LIVE — EXPO_PUBLIC_MEMBERSHIP_API_URL is set. Contract on `liveBackend` below. The SERVER verifies the payment and
//           decides whether the membership is activated; the app never activates a paid plan on its own.
//  * DEMO — no URL set. Everything is simulated on the device so every screen/state can be seen. Delete once live.

export type PlanId = 'essentials' | 'signature';
export type PlanStatus = 'Free' | 'Active' | 'Expired';
export type PlanPaymentStatus = 'success' | 'pending' | 'failed';
export type BenefitKind = 'alteration' | 'preview' | 'representative';

export interface PlanBenefit {
  title: string;
  detail: string;
}

/** Everything the Admin can change from the Admin Panel (served by GET {API}/membership/config). */
export interface PlanConfig {
  /** Current annual fee (₹) */
  annualFee: number;
  /** Regular annual price (₹), shown struck-through */
  regularPrice: number;
  /** Introductory price (₹) for the first `introLimit` customers */
  introPrice: number;
  introLimit: number;
  validityMonths: number;
  /** Essentials: alterations per ORDER · Signature: alterations per MEMBERSHIP YEAR */
  essentialsAlterationsPerOrder: number;
  signatureAlterationsPerYear: number;
  essentialsPreviewsPerOrder: number;
  signaturePreviewsPerOrder: number;
  /** Reward-point multiplier applied to Signature orders (1 = no extra points, 1.25 = +25 %) */
  signaturePointsMultiplier: number;
  /** show the "renew" prompt this many days before expiry */
  renewWindowDays: number;
  /** send an expiry reminder this many days before expiry (each fires once) */
  reminderDays: number[];
  /** optional Admin-written benefit lists; when absent the built-in wording below is used */
  essentialsBenefits?: PlanBenefit[];
  signatureBenefits?: PlanBenefit[];
}

export const DEFAULT_PLAN_CONFIG: PlanConfig = {
  annualFee: 499,
  regularPrice: 799,
  introPrice: 399,
  introLimit: 100,
  validityMonths: 12,
  essentialsAlterationsPerOrder: 3,
  signatureAlterationsPerYear: 5,
  essentialsPreviewsPerOrder: 3,
  signaturePreviewsPerOrder: 5,
  signaturePointsMultiplier: 1.25,
  renewWindowDays: 30,
  reminderDays: [30, 7, 1],
};

/** @deprecated kept so old imports still compile — screens should read `usePlanMembership().config` */
export const PLAN_CONFIG = DEFAULT_PLAN_CONFIG;

const num = (v: unknown, fallback: number, min = 0) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= min ? n : fallback;
};
const benefitList = (v: unknown): PlanBenefit[] | undefined =>
  Array.isArray(v) && v.length && v.every((b) => b && typeof b.title === 'string' && typeof b.detail === 'string')
    ? (v as PlanBenefit[]).map((b) => ({ title: b.title, detail: b.detail }))
    : undefined;

/** Validates whatever the server sent; any bad / missing field falls back to the default. */
export function sanitizeConfig(raw: Partial<Record<keyof PlanConfig, unknown>> | null | undefined): PlanConfig {
  const d = DEFAULT_PLAN_CONFIG;
  const r = raw ?? {};
  const days = Array.isArray(r.reminderDays) ? (r.reminderDays as unknown[]).map((x) => Math.round(Number(x))).filter((x) => Number.isFinite(x) && x > 0) : [];
  return {
    annualFee: num(r.annualFee, d.annualFee),
    regularPrice: num(r.regularPrice, d.regularPrice),
    introPrice: num(r.introPrice, d.introPrice),
    introLimit: Math.round(num(r.introLimit, d.introLimit)),
    validityMonths: Math.max(1, Math.round(num(r.validityMonths, d.validityMonths, 1))),
    essentialsAlterationsPerOrder: Math.round(num(r.essentialsAlterationsPerOrder, d.essentialsAlterationsPerOrder)),
    signatureAlterationsPerYear: Math.round(num(r.signatureAlterationsPerYear, d.signatureAlterationsPerYear)),
    essentialsPreviewsPerOrder: Math.round(num(r.essentialsPreviewsPerOrder, d.essentialsPreviewsPerOrder)),
    signaturePreviewsPerOrder: Math.round(num(r.signaturePreviewsPerOrder, d.signaturePreviewsPerOrder)),
    signaturePointsMultiplier: num(r.signaturePointsMultiplier, d.signaturePointsMultiplier, 1),
    renewWindowDays: Math.round(num(r.renewWindowDays, d.renewWindowDays)),
    reminderDays: days.length ? Array.from(new Set(days)).sort((a, b) => b - a) : d.reminderDays,
    essentialsBenefits: benefitList(r.essentialsBenefits),
    signatureBenefits: benefitList(r.signatureBenefits),
  };
}

export interface PlanContent {
  essentialsBenefits: PlanBenefit[];
  signatureBenefits: PlanBenefit[];
  comparison: { feature: string; essentials: string; signature: string }[];
  terms: string[];
  essentialsAlterationsLabel: string;
}

/** All customer-facing wording, rebuilt from the live config so the Admin's numbers always show correctly. */
export function buildPlanContent(c: PlanConfig): PlanContent {
  const extra = c.signaturePointsMultiplier > 1 ? `${c.signaturePointsMultiplier}× reward points on every Signature order.` : 'Additional reward points as configured by Admin.';
  const essentialsBenefits: PlanBenefit[] = c.essentialsBenefits ?? [
    { title: 'Free Alterations', detail: `Up to ${c.essentialsAlterationsPerOrder} eligible minor alterations per order.` },
    { title: 'Design Preview', detail: `Up to ${c.essentialsPreviewsPerOrder} design previews per order to visualise the selected material as a stitched garment before order confirmation.` },
    { title: 'Doorstep Representative Booking', detail: 'Free booking of a CATTERFLY Representative, subject to serviceability and appointment availability.' },
    { title: 'Tailoring Queue', detail: 'Standard tailoring queue.' },
    { title: 'Measurement Profile', detail: 'Save and manage personal garment measurements.' },
    { title: 'Design Catalogue', detail: 'Access to available designs and material collections.' },
    { title: 'Order Tracking', detail: 'Standard order tracking and notifications.' },
    { title: 'Customer Support', detail: 'Standard customer support.' },
    { title: 'Rewards', detail: 'Access to regular reward points and referral programmes.' },
    { title: 'Offers', detail: 'Access to general CATTERFLY offers and promotions.' },
  ];
  const signatureBenefits: PlanBenefit[] = c.signatureBenefits ?? [
    { title: 'Free Alterations', detail: `Up to ${c.signatureAlterationsPerYear} eligible minor alterations per membership year.` },
    { title: 'Design Preview', detail: `Up to ${c.signaturePreviewsPerOrder} design previews per order.` },
    { title: 'Priority Representative Booking', detail: 'Priority access to available doorstep Representative appointments.' },
    { title: 'Priority Tailoring', detail: 'Priority placement in the tailoring queue.' },
    { title: 'Personal Assistance', detail: 'Personal assistance for order booking, design selection and order-related queries.' },
    { title: 'Personalised Design Consultation', detail: 'Assistance in selecting suitable designs, garment styles and materials.' },
    { title: 'Measurement Assistance', detail: 'Priority access to measurement appointments and measurement-related assistance.' },
    { title: 'Priority Customer Support', detail: 'Faster handling of customer queries.' },
    { title: 'Enhanced Rewards', detail: extra },
    { title: 'Exclusive Offers', detail: 'Access to selected Signature-member discounts and promotions.' },
    { title: 'Early Collection Access', detail: 'Early access to selected new collections and designs.' },
    { title: 'Special Occasion Benefits', detail: 'Birthday and anniversary privileges as configured by Admin.' },
  ];
  return {
    essentialsBenefits,
    signatureBenefits,
    comparison: [
      { feature: 'Free Alterations', essentials: `${c.essentialsAlterationsPerOrder} per order`, signature: `${c.signatureAlterationsPerYear} per membership year` },
      { feature: 'Design Previews', essentials: `${c.essentialsPreviewsPerOrder} per order`, signature: `${c.signaturePreviewsPerOrder} per order` },
      { feature: 'Representative Booking', essentials: 'Free standard booking', signature: 'Priority booking' },
      { feature: 'Tailoring Queue', essentials: 'Standard', signature: 'Priority' },
      { feature: 'Personal Assistance', essentials: 'Standard support', signature: 'Personal assistance' },
      { feature: 'Design Consultation', essentials: 'Standard catalogue', signature: 'Personalised consultation' },
      { feature: 'Customer Support', essentials: 'Standard', signature: 'Priority' },
      { feature: 'Rewards', essentials: 'Regular points', signature: c.signaturePointsMultiplier > 1 ? `${c.signaturePointsMultiplier}× points` : 'Enhanced points' },
      { feature: 'Offers', essentials: 'General offers', signature: 'Exclusive offers' },
    ],
    terms: [
      `Signature membership is valid for ${c.validityMonths} months from the activation date.`,
      'The membership is activated only after your payment has been successfully verified. Failed or pending payments do not activate it.',
      `Free alterations are limited to ${c.signatureAlterationsPerYear} eligible minor alterations per membership year, as per the CATTERFLY alteration policy.`,
      'Rewards, birthday / anniversary privileges and exclusive offers are as configured by CATTERFLY and may change from time to time.',
      'Representative, measurement and tailoring priority is subject to serviceability and availability.',
      'Membership fees are non-transferable. Refunds, if any, are as per the CATTERFLY refund policy.',
      'When the membership expires, your account returns to CATTERFLY Essentials. Renew any time to continue Signature benefits.',
    ],
    essentialsAlterationsLabel: `${c.essentialsAlterationsPerOrder} per order`,
  };
}

// Static copies built from the defaults — only for old imports; screens should use `usePlanMembership().content`.
const _d = buildPlanContent(DEFAULT_PLAN_CONFIG);
export const ESSENTIALS_BENEFITS = _d.essentialsBenefits;
export const SIGNATURE_BENEFITS = _d.signatureBenefits;
export const COMPARISON_ROWS = _d.comparison;
export const SIGNATURE_TERMS = _d.terms;
export const ESSENTIALS_ALTERATIONS_LABEL = _d.essentialsAlterationsLabel;

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

export const rupees = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;
export const planDate = (ms: number) => new Date(ms).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

export function addMonths(ms: number, months: number): number {
  const d = new Date(ms);
  d.setMonth(d.getMonth() + months);
  return d.getTime();
}

/** Start of the CURRENT membership year (a membership that was renewed early spans two years — the allowance resets each year). */
export function membershipYearStart(activatedAt: number, now: number): number {
  let start = activatedAt;
  for (let k = 1; k < 20; k += 1) {
    const next = addMonths(activatedAt, 12 * k);
    if (next > now) break;
    start = next;
  }
  return start;
}

/** Price the customer pays now. The intro price applies once per customer, while slots last. */
export function priceFor(cfg: PlanConfig, introSlotsLeft: number, introAlreadyUsed: boolean): { amount: number; isIntro: boolean } {
  const isIntro = introSlotsLeft > 0 && !introAlreadyUsed;
  return { amount: isIntro ? cfg.introPrice : cfg.annualFee, isIntro };
}

/* ------------------------------------------------------------------ */
/* Backend                                                             */
/* ------------------------------------------------------------------ */

export interface PurchaseRequest {
  customerKey: string;
  customerId: string;
  amount: number;
  isIntro: boolean;
}

export interface PurchaseResult {
  status: PlanPaymentStatus;
  paymentId: string;
  /** gateway reference shown in payment history */
  gatewayRef?: string;
  methodLabel: string;
  /** only when status === 'success' (server-verified) */
  activatedAt?: number;
  expiresAt?: number;
  failureReason?: string;
}

export interface UsageRecord {
  id: string;
  kind: BenefitKind;
  orderId?: string;
  at: number;
}

/** What the app reports so Admin can see every customer's status and benefit utilisation. */
export interface MembershipSnapshot {
  customerKey: string;
  customerId: string;
  plan: PlanId;
  status: PlanStatus;
  activatedAt: number | null;
  expiresAt: number | null;
  usage: UsageRecord[];
  totals: { alterations: number; previews: number; representative: number };
}

/** What the server returns for a customer (the server's copy wins for dates and usage). */
export interface ServerMembership {
  activatedAt: number | null;
  expiresAt: number | null;
  usage: UsageRecord[];
}

export interface AlterationRequest {
  customerKey: string;
  orderId: string;
  note: string;
}

export interface MembershipBackend {
  live: boolean;
  /** Admin-configured prices / limits / benefits. null = could not load (keep what is cached). */
  fetchConfig(): Promise<Partial<PlanConfig> | null>;
  /** How many of the introductory-offer places are still open (server-counted). */
  introSlotsLeft(): Promise<number>;
  purchase(req: PurchaseRequest): Promise<PurchaseResult>;
  /** Re-check a payment that was 'pending'. */
  checkPayment(customerKey: string, paymentId: string): Promise<PurchaseResult>;
  /** Upsert the customer. The first call after registration enrols them in Essentials; later calls keep Admin's view current. */
  syncCustomer(s: MembershipSnapshot): Promise<void>;
  fetchCustomer(customerKey: string): Promise<ServerMembership | null>;
  requestAlteration(r: AlterationRequest): Promise<{ ok: boolean; message: string }>;
}

const API = process.env.EXPO_PUBLIC_MEMBERSHIP_API_URL;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const newId = () => `MP-${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 1296).toString(36).toUpperCase()}`;

/**
 * LIVE contract (your backend; it talks to the payment gateway and verifies the signature / webhook):
 *   GET  {API}/membership/config                                      -> Partial<PlanConfig>   (Admin Panel → Membership settings)
 *   GET  {API}/membership/signature/intro-slots                      -> { left: number }
 *   POST {API}/membership/signature/purchase   { customerKey, customerId, amount, isIntro }
 *        -> { status: 'success'|'pending'|'failed', paymentId, gatewayRef?, methodLabel, activatedAt?, expiresAt?, failureReason? }
 *        (the gateway checkout is opened by the SDK before/while this runs; 'success' means the SERVER verified the payment)
 *   GET  {API}/membership/signature/payments/{paymentId}?customerKey=…  -> same shape (used to re-check a pending payment)
 *   PUT  {API}/membership/customers/{customerKey}   MembershipSnapshot -> 204
 *        Creates the Essentials record if it does not exist. The server MUST ignore activatedAt / expiresAt in this body for paid
 *        plans — it owns them from verified payments. Admin lists customers, status and usage from this data.
 *   GET  {API}/membership/customers/{customerKey}                      -> { activatedAt, expiresAt, usage[] }
 *   POST {API}/membership/alterations   { customerKey, orderId, note } -> { ok, message }   (server re-checks the allowance)
 */
const liveBackend: MembershipBackend = {
  live: true,
  async fetchConfig() {
    const r = await fetch(`${API}/membership/config`);
    if (!r.ok) return null;
    return (await r.json()) as Partial<PlanConfig>;
  },
  async introSlotsLeft() {
    const r = await fetch(`${API}/membership/signature/intro-slots`);
    if (!r.ok) throw new Error('Could not load offer availability');
    const j = await r.json();
    return Math.max(0, Number(j.left) || 0);
  },
  async purchase(req) {
    const r = await fetch(`${API}/membership/signature/purchase`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req),
    });
    if (!r.ok) throw new Error('Payment could not be started. Please try again.');
    return (await r.json()) as PurchaseResult;
  },
  async checkPayment(customerKey, paymentId) {
    const r = await fetch(`${API}/membership/signature/payments/${encodeURIComponent(paymentId)}?customerKey=${encodeURIComponent(customerKey)}`);
    if (!r.ok) throw new Error('Could not check the payment status.');
    return (await r.json()) as PurchaseResult;
  },
  async syncCustomer(s) {
    await fetch(`${API}/membership/customers/${encodeURIComponent(s.customerKey)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(s),
    });
  },
  async fetchCustomer(customerKey) {
    const r = await fetch(`${API}/membership/customers/${encodeURIComponent(customerKey)}`);
    if (!r.ok) return null;
    const j = await r.json();
    return {
      activatedAt: j.activatedAt == null ? null : Number(j.activatedAt),
      expiresAt: j.expiresAt == null ? null : Number(j.expiresAt),
      usage: Array.isArray(j.usage) ? j.usage : [],
    };
  },
  async requestAlteration(req) {
    const r = await fetch(`${API}/membership/alterations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req),
    });
    if (!r.ok) return { ok: false, message: 'The alteration request could not be sent. Please try again.' };
    const j = await r.json().catch(() => ({}));
    return { ok: j.ok !== false, message: typeof j.message === 'string' ? j.message : 'Your alteration request has been sent.' };
  },
};

/** DEMO: always succeeds. To try the other states set DEMO_PURCHASE_OUTCOME to 'pending' or 'failed'. */
export const DEMO_PURCHASE_OUTCOME: PlanPaymentStatus = 'success';

const demoBackend: MembershipBackend = {
  live: false,
  async fetchConfig() {
    return null; // demo: use DEFAULT_PLAN_CONFIG (edit it above to try other prices / limits)
  },
  async introSlotsLeft() {
    return DEFAULT_PLAN_CONFIG.introLimit; // demo: all places open
  },
  async purchase(req) {
    await sleep(1400);
    const paymentId = newId();
    if (DEMO_PURCHASE_OUTCOME === 'success') {
      const now = Date.now();
      return { status: 'success', paymentId, gatewayRef: `demo_${paymentId}`, methodLabel: 'UPI (demo)', activatedAt: now, expiresAt: addMonths(now, DEFAULT_PLAN_CONFIG.validityMonths) };
    }
    if (DEMO_PURCHASE_OUTCOME === 'pending') return { status: 'pending', paymentId, methodLabel: 'UPI (demo)' };
    return { status: 'failed', paymentId, methodLabel: 'UPI (demo)', failureReason: 'The payment was declined by the bank.' };
  },
  async checkPayment(_k, paymentId) {
    await sleep(800);
    const now = Date.now();
    return { status: 'success', paymentId, gatewayRef: `demo_${paymentId}`, methodLabel: 'UPI (demo)', activatedAt: now, expiresAt: addMonths(now, DEFAULT_PLAN_CONFIG.validityMonths) };
  },
  async syncCustomer() {
    /* demo: nothing to send */
  },
  async fetchCustomer() {
    return null;
  },
  async requestAlteration() {
    await sleep(600);
    return { ok: true, message: 'Your alteration request has been sent.' };
  },
};

export const membershipBackend: MembershipBackend = API ? liveBackend : demoBackend;