// LOCATION: src/lib/orderConfirmation.ts   (NEW file)
// Everything that happens between "payment taken" and "order confirmed":
//   1. verifyPayment()        – asks YOUR server to confirm the payment with the gateway before an order is created
//   2. generateOrderId()      – unique Order ID (the server's ID wins when it sends one)
//   3. buildOrderConfirmation – links every material / measurement / design ID to the Order ID + integrity checksum
//   4. deepClone / deepFreeze – the order keeps its OWN frozen copy, so a later change to the saved measurement profile or a design preference
//                               can never change an order that is already confirmed
//   5. submitOrderToAdmin     – hands the complete order to the backend so authorised Admin users can see it (retries when offline)
//
// ───────────────────────── BACKEND CONTRACT (EXPO_PUBLIC_PAYMENTS_API_URL, Bearer customer token) ─────────────────────────
//   POST /payments/verify   body { amount, method, customerId, cartId, idempotencyKey, gateway? }
//                           -> { verified: boolean, reference?: string, orderId?: string, message?: string }
//                           The server checks the gateway signature / payment status and the amount. Never trust the device for this.
//   POST /orders            header Idempotency-Key: <orderId>   body AdminOrderRecord (below)   -> 200 / 201 / 409 (already stored = OK)
//                           The server stores it, then sends the customer's SMS / email / push confirmation and notifies Admin.
//   GET  /admin/orders, GET /admin/orders/:orderId   -> ONLY for users holding an admin role. Enforce this on the server (role / scope check);
//                           the customer app can never grant or check Admin access itself.
// Without the URL (development) the app runs in DEMO mode: payment is accepted, and orders are kept in a local outbox.
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { CheckoutOrderSummary, Order, OrderConfirmation } from '../types';

const API_URL = (process.env.EXPO_PUBLIC_PAYMENTS_API_URL ?? '').replace(/\/$/, '');
export const IS_LIVE_ORDERS = !!API_URL;

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */

/** Plain-data copy (orders hold only JSON-safe values). */
export function deepClone<T>(v: T): T {
  return v === undefined ? v : (JSON.parse(JSON.stringify(v)) as T);
}

/** Makes an object (and everything inside it) read-only. Any later attempt to edit it is ignored / throws in strict mode. */
export function deepFreeze<T>(v: T): T {
  if (v && typeof v === 'object' && !Object.isFrozen(v)) {
    Object.values(v as Record<string, unknown>).forEach((x) => deepFreeze(x));
    Object.freeze(v);
  }
  return v;
}

/** Stable JSON (sorted keys) so the same content always gives the same checksum. */
function stable(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(stable).join(',')}]`;
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return `{${Object.keys(o).sort().filter((k) => o[k] !== undefined).map((k) => `${JSON.stringify(k)}:${stable(o[k])}`).join(',')}}`;
  }
  return JSON.stringify(v) ?? 'null';
}

/** FNV-1a 32-bit — a quick fingerprint to spot accidental / local changes. NOT a security feature. */
function fingerprint(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

const uniq = <T,>(list: (T | undefined | null | '')[]): T[] => Array.from(new Set(list.filter((x): x is T => !!x)));

/* ------------------------------------------------------------------ */
/* 1. payment verification                                             */
/* ------------------------------------------------------------------ */

export interface PaymentVerification {
  verified: boolean;
  reference?: string;
  /** Order ID assigned by the server (used as-is when present) */
  orderId?: string;
  message?: string;
  mode: 'gateway' | 'demo';
}

export interface VerifyInput {
  amount: number;
  method: string;
  customerId: string;
  cartId: string;
  /** same value on every retry of the same payment, so a double tap can never create two orders */
  idempotencyKey: string;
  /** whatever your gateway SDK returned (payment id, order id, signature) — forwarded untouched for the server to verify */
  gateway?: unknown;
}

async function sessionToken(): Promise<string | null> {
  try {
    const raw = await AsyncStorage.getItem('catterfly:session'); // written by AuthContext
    return raw ? (JSON.parse(raw) as { token?: string }).token ?? null : null;
  } catch {
    return null;
  }
}

async function post<T>(path: string, body: unknown, headers: Record<string, string> = {}): Promise<{ status: number; data?: T }> {
  const token = await sessionToken();
  const res = await fetch(`${API_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
    body: JSON.stringify(body),
  });
  const text = res.status === 204 ? '' : await res.text();
  let data: T | undefined;
  try {
    data = text ? (JSON.parse(text) as T) : undefined;
  } catch {
    /* ignore */
  }
  return { status: res.status, data };
}

export async function verifyPayment(i: VerifyInput): Promise<PaymentVerification> {
  if (!IS_LIVE_ORDERS) {
    return { verified: true, reference: `DEMO-${i.idempotencyKey.slice(-8).toUpperCase()}`, mode: 'demo' };
  }
  try {
    const r = await post<{ verified?: boolean; reference?: string; orderId?: string; message?: string }>('/payments/verify', i);
    if (r.status >= 200 && r.status < 300 && r.data?.verified) {
      return { verified: true, reference: r.data.reference, orderId: r.data.orderId, mode: 'gateway' };
    }
    return { verified: false, message: r.data?.message || 'We could not verify your payment. If money was deducted it will be refunded automatically.', mode: 'gateway' };
  } catch {
    return { verified: false, message: 'No connection while verifying your payment. Please check your internet and try again — you will not be charged twice.', mode: 'gateway' };
  }
}

/* ------------------------------------------------------------------ */
/* 2. unique Order ID                                                  */
/* ------------------------------------------------------------------ */

/** "CT" + 5 digits (same format as before), re-rolled until it is not already used. Falls back to 6 digits if the 5-digit space is crowded. */
export function generateOrderId(taken: Iterable<string>, preferred?: string): string {
  const used = new Set(taken);
  if (preferred && !used.has(preferred)) return preferred;
  for (let digits = 5; digits <= 8; digits++) {
    const min = 10 ** (digits - 1);
    for (let n = 0; n < 50; n++) {
      const id = `CT${Math.floor(min + Math.random() * 9 * min)}`;
      if (!used.has(id)) return id;
    }
  }
  return `CT${Date.now()}`; // practically unreachable
}

/* ------------------------------------------------------------------ */
/* 3. confirmation record                                              */
/* ------------------------------------------------------------------ */

type Sealed = Pick<Order, 'id' | 'designName' | 'category' | 'amount' | 'materialOnly' | 'measurementSnapshot' | 'designStudio' | 'checkoutSummary' | 'details' | 'deliveryAddress' | 'paymentMethod'>;

const contentOf = (o: Sealed) => ({
  id: o.id, designName: o.designName, category: o.category, amount: o.amount, materialOnly: !!o.materialOnly,
  measurementSnapshot: o.measurementSnapshot, designStudio: o.designStudio, checkoutSummary: o.checkoutSummary, details: o.details, deliveryAddress: o.deliveryAddress,
});

export function buildOrderConfirmation(o: Sealed, v: { reference?: string; mode: 'gateway' | 'demo' }): OrderConfirmation {
  const s = o.checkoutSummary as CheckoutOrderSummary;
  return {
    orderId: o.id,
    confirmedAt: new Date().toISOString(),
    paymentReference: v.reference,
    verifiedBy: v.mode,
    links: {
      customerId: s?.customerId ?? '',
      cartId: s?.cartId ?? '',
      materialIds: uniq(s?.items.flatMap((it) => it.materialIds) ?? []),
      designIds: s?.design.selectedDesignIds ?? [],
      referenceIds: s?.design.references.map((r) => r.id) ?? [],
      measurementProfileId: s?.measurement.profileId,
      measurementProfileVersion: s?.measurement.profileVersion,
      representativeBookingId: s?.representativeBooking?.bookingId,
      videoTicketId: s?.videoAssistance?.ticketId,
    },
    checksum: fingerprint(stable(contentOf(o))),
    schemaVersion: 1,
  };
}

/** true when the order content still matches the checksum written at confirmation. */
export function verifyOrderIntegrity(o: Order): boolean {
  return !o.confirmation || o.confirmation.checksum === fingerprint(stable(contentOf(o as Sealed)));
}

/* ------------------------------------------------------------------ */
/* 4. Admin hand-off                                                   */
/* ------------------------------------------------------------------ */

/** The complete, flat record the backend stores for Admin. Everything is linked by `orderId`. */
export interface AdminOrderRecord {
  schemaVersion: 1;
  orderId: string;
  customerId: string;
  placedOn: string;
  confirmedAt: string;
  orderType: 'material_only' | 'material_and_stitching';
  payment: { status: 'paid'; method?: string; reference?: string; verifiedBy: 'gateway' | 'demo'; amountPaid: number; paidOn?: string };
  links: OrderConfirmation['links'];
  /** frozen copies — identical to what the customer confirmed, whatever happens to their profile later */
  measurementSnapshot?: Order['measurementSnapshot'];
  designStudio?: Order['designStudio'];
  details?: Order['details'];
  deliveryAddress?: Order['deliveryAddress'];
  checkoutSummary?: CheckoutOrderSummary;
  planBenefits?: Order['planBenefits'];
  checksum: string;
}

export function buildAdminOrderRecord(o: Order): AdminOrderRecord {
  const c = o.confirmation as OrderConfirmation;
  return deepClone({
    schemaVersion: 1,
    orderId: o.id,
    customerId: c.links.customerId,
    placedOn: o.placedOn,
    confirmedAt: c.confirmedAt,
    orderType: o.materialOnly ? 'material_only' : 'material_and_stitching',
    payment: { status: 'paid', method: o.paymentMethod, reference: c.paymentReference, verifiedBy: c.verifiedBy, amountPaid: o.checkoutSummary?.finalPayable ?? o.amount, paidOn: o.paidOn },
    links: c.links,
    measurementSnapshot: o.measurementSnapshot,
    designStudio: o.designStudio,
    details: o.details,
    deliveryAddress: o.deliveryAddress,
    checkoutSummary: o.checkoutSummary,
    planBenefits: o.planBenefits,
    checksum: c.checksum,
  } as AdminOrderRecord);
}

const OUTBOX_KEY = 'catterfly:order-outbox.v1';
const DEMO_ADMIN_KEY = 'catterfly:demo-admin-orders.v1'; // DEMO only: stands in for the Admin database

async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

async function sendOne(rec: AdminOrderRecord): Promise<boolean> {
  if (!IS_LIVE_ORDERS) {
    const all = await readJson<Record<string, AdminOrderRecord>>(DEMO_ADMIN_KEY, {});
    all[rec.orderId] = rec; // keyed by orderId -> sending twice never duplicates
    await AsyncStorage.setItem(DEMO_ADMIN_KEY, JSON.stringify(all)).catch(() => {});
    return true;
  }
  try {
    const r = await post('/orders', rec, { 'Idempotency-Key': rec.orderId });
    return (r.status >= 200 && r.status < 300) || r.status === 409; // 409 = server already has it
  } catch {
    return false;
  }
}

/** Sends the order to the backend; if that fails (offline, server down) it is kept in a local outbox and retried by flushOrderOutbox(). */
export async function submitOrderToAdmin(rec: AdminOrderRecord): Promise<'sent' | 'queued'> {
  if (await sendOne(rec)) return 'sent';
  const box = await readJson<AdminOrderRecord[]>(OUTBOX_KEY, []);
  if (!box.some((b) => b.orderId === rec.orderId)) box.push(rec);
  await AsyncStorage.setItem(OUTBOX_KEY, JSON.stringify(box)).catch(() => {});
  return 'queued';
}

/** Retries every order that could not be sent earlier. Call on app start and whenever the connection returns. */
export async function flushOrderOutbox(): Promise<number> {
  const box = await readJson<AdminOrderRecord[]>(OUTBOX_KEY, []);
  if (!box.length) return 0;
  const left: AdminOrderRecord[] = [];
  for (const rec of box) if (!(await sendOne(rec))) left.push(rec);
  await AsyncStorage.setItem(OUTBOX_KEY, JSON.stringify(left)).catch(() => {});
  return box.length - left.length;
}