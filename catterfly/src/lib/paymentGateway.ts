// LOCATION: src/lib/paymentGateway.ts   (NEW FILE)
// PAYMENTS — data model + backend / payment-gateway access layer.
//
// ───────────────────────────── SECURITY MODEL (read this first) ─────────────────────────────
//  * CATTERFLY never sees, types, stores or logs a card number (PAN), CVV or full expiry — not in this app, not in
//    AsyncStorage, not in our backend. There is deliberately NO card-number TextInput anywhere in the Payments screens.
//  * Adding a card is done by the PAYMENT GATEWAY'S OWN secure UI (hosted sheet / SDK field — Razorpay Checkout,
//    Stripe PaymentSheet, Cashfree SDK …). The gateway tokenises the card and returns only a TOKEN REFERENCE plus
//    non-sensitive display data (network, last 4 digits, expiry month/year). That is all `SavedCard` holds.
//  * Real charges later use the token reference on the gateway / our server; the app only ever passes the token id.
//  * Saved methods and the transaction history come from OUR BACKEND (which talks to the gateway and receives its
//    webhooks) — the app is only a viewer. Never trust the device as the source of truth for money.
//
// ───────────────────────────── TWO MODES ─────────────────────────────
//  * LIVE  — EXPO_PUBLIC_PAYMENTS_API_URL is set. The REST contract is documented on `liveBackend` below.
//  * DEMO  — no URL set (development). Saved methods are kept on the device (display data only) and sample
//            transactions / credits are generated so every screen can be seen. The screens show a "demo data" note.

import AsyncStorage from '@react-native-async-storage/async-storage';

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type TxnStatus = 'success' | 'pending' | 'failed' | 'refunded' | 'partially_refunded';
export type RefundStatus = 'initiated' | 'processing' | 'completed' | 'failed';
export type MethodKind = 'card' | 'upi' | 'wallet' | 'credits' | 'netbanking' | 'other';

/** A tokenised card. `id` is the gateway's token reference (e.g. Razorpay `token_…`, Stripe `pm_…`) — NOT card data. */
export interface SavedCard {
  id: string;
  /** 'visa' | 'mastercard' | 'rupay' | 'amex' | … (lower-case, as reported by the gateway) */
  network: string;
  last4: string;
  expMonth: number;
  expYear: number;
  issuer?: string;
  isDefault: boolean;
  createdAt: number;
}

export interface SavedUpi {
  id: string;
  /** UPI ID / VPA as verified by the gateway, e.g. 'ananya@okhdfcbank' */
  vpa: string;
  isDefault: boolean;
  createdAt: number;
}

/** A wallet the customer has linked (only linked wallets are returned). */
export interface WalletLink {
  /** matches `PaymentConfig.methods.wallets.providers[].id` */
  providerId: string;
  /** masked identifier shown to the customer, e.g. '+91 ••••••4321' */
  linkedAs?: string;
  /** balance, only when the provider exposes it */
  balance?: number;
  currency?: string;
  linkedAt: number;
}

export interface CreditEntry {
  id: string;
  type: 'credit' | 'debit' | 'refund' | 'expiry';
  /** always positive; `type` decides the direction */
  amount: number;
  currency: string;
  note: string;
  orderId?: string;
  at: number;
  expiresAt?: number;
}

export interface CreditsAccount {
  balance: number;
  currency: string;
  ledger: CreditEntry[];
}

export interface Refund {
  id: string;
  transactionId: string;
  orderId?: string;
  amount: number;
  currency: string;
  status: RefundStatus;
  reason?: string;
  /** where the money goes, e.g. 'Visa •••• 4242' or 'CATTERFLY Credits' */
  destination: string;
  initiatedAt: number;
  /** estimated arrival (epoch ms) while not completed */
  expectedBy?: number;
  completedAt?: number;
  /** bank / acquirer reference (ARN / UTR) once available */
  referenceNo?: string;
}

export interface PaymentTransaction {
  id: string;
  orderId?: string;
  description: string;
  amount: number;
  currency: string;
  status: TxnStatus;
  method: MethodKind;
  /** ready-to-show label, e.g. 'Visa •••• 4242' · 'UPI · an••••@okhdfcbank' · 'Paytm Wallet' */
  methodLabel: string;
  createdAt: number;
  /** gateway payment id, shown for support queries */
  gatewayRef?: string;
  /** customer-friendly reason when status is 'failed' */
  failureReason?: string;
  refunds?: Refund[];
}

export interface PaymentsSnapshot {
  cards: SavedCard[];
  upi: SavedUpi[];
  wallets: WalletLink[];
  credits: CreditsAccount;
  transactions: PaymentTransaction[];
}

export class PaymentsError extends Error {
  /** true when the customer simply closed the gateway sheet — not an error worth showing */
  cancelled: boolean;
  constructor(message: string, cancelled = false) {
    super(message);
    this.cancelled = cancelled;
  }
}

export interface PaymentsBackend {
  live: boolean;
  load(customerKey: string, defaultCurrency: string): Promise<PaymentsSnapshot>;
  /** Opens the gateway's secure card capture and returns the token reference + display data. */
  addCard(customerKey: string): Promise<SavedCard>;
  removeCard(customerKey: string, id: string): Promise<void>;
  setDefaultCard(customerKey: string, id: string): Promise<void>;
  /** The gateway verifies the VPA exists before it is saved. */
  addUpi(customerKey: string, vpa: string): Promise<SavedUpi>;
  removeUpi(customerKey: string, id: string): Promise<void>;
  linkWallet(customerKey: string, providerId: string): Promise<WalletLink>;
  unlinkWallet(customerKey: string, providerId: string): Promise<void>;
}

/* ------------------------------------------------------------------ */
/* Display helpers (no sensitive data involved)                        */
/* ------------------------------------------------------------------ */

export const NETWORK_LABEL: Record<string, string> = { visa: 'Visa', mastercard: 'Mastercard', rupay: 'RuPay', amex: 'American Express', diners: 'Diners Club', maestro: 'Maestro' };
export const networkLabel = (n: string) => NETWORK_LABEL[n.toLowerCase()] ?? n.charAt(0).toUpperCase() + n.slice(1);
export const cardLabel = (c: Pick<SavedCard, 'network' | 'last4'>) => `${networkLabel(c.network)} •••• ${c.last4}`;

/** 'ananya@okhdfcbank' -> 'an•••••@okhdfcbank' */
export function maskVpa(vpa: string): string {
  const [name, handle] = vpa.split('@');
  if (!handle) return vpa;
  return `${name.slice(0, 2)}${'•'.repeat(Math.max(2, Math.min(5, name.length - 2)))}@${handle}`;
}

export const UPI_PATTERN = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/;
export const isValidVpa = (v: string) => UPI_PATTERN.test(v.trim());

export const isCardExpired = (c: Pick<SavedCard, 'expMonth' | 'expYear'>, now = new Date()) =>
  c.expYear < now.getFullYear() || (c.expYear === now.getFullYear() && c.expMonth < now.getMonth() + 1);

/* ------------------------------------------------------------------ */
/* Gateway secure card sheet — THE hook point for your gateway SDK     */
/* ------------------------------------------------------------------ */

/** What your backend returns from `POST /payments/cards/setup`: opaque, gateway-specific parameters for the SDK. */
export type CardSetupSession = { setupId: string; gateway: Record<string, unknown> };
/** What the gateway SDK hands back after the customer finished in ITS secure UI — tokens / ids only. */
export type CardSheetResult = Record<string, unknown>;
type CardSheetImpl = (session: CardSetupSession) => Promise<CardSheetResult>;

let cardSheetImpl: CardSheetImpl | null = null;

/**
 * Register your gateway's secure card capture ONCE at app start (e.g. in App.tsx), for example:
 *
 *   // Stripe (@stripe/stripe-react-native) — SetupIntent
 *   setSecureCardSheet(async ({ gateway }) => {
 *     const init = await initPaymentSheet({ setupIntentClientSecret: String(gateway.clientSecret), merchantDisplayName: 'CATTERFLY' });
 *     if (init.error) throw new Error(init.error.message);
 *     const res = await presentPaymentSheet();
 *     if (res.error) throw new PaymentsError(res.error.message, res.error.code === 'Canceled');
 *     return { ok: true };
 *   });
 *
 *   // Razorpay (react-native-razorpay) — tokenisation / save-card checkout
 *   setSecureCardSheet(async ({ gateway }) => RazorpayCheckout.open({ ...gateway, name: 'CATTERFLY' }));
 *
 * Whatever you return is forwarded to your backend (`/cards/confirm`) which verifies it with the gateway and replies
 * with the display data only. Throw `new PaymentsError(msg, true)` when the customer just closes the sheet.
 */
export function setSecureCardSheet(impl: CardSheetImpl) {
  cardSheetImpl = impl;
}

async function openSecureCardSheet(session: CardSetupSession): Promise<CardSheetResult> {
  if (!cardSheetImpl) {
    throw new PaymentsError('Card saving is not available yet. Please try again later.');
  }
  return cardSheetImpl(session);
}

/* ------------------------------------------------------------------ */
/* LIVE backend (your server ⇄ payment gateway)                        */
/* ------------------------------------------------------------------ */
// Base URL:  EXPO_PUBLIC_PAYMENTS_API_URL      Auth: `Authorization: Bearer <customer session token>`
// All amounts are DECIMAL MAJOR UNITS (1499.5 = ₹1,499.50) with an ISO currency code. All times are epoch milliseconds.
//
//   GET    /payments/snapshot                  -> PaymentsSnapshot
//   POST   /payments/cards/setup               -> CardSetupSession            (server creates the gateway setup / customer session)
//   POST   /payments/cards/confirm             body { setupId, result }       -> SavedCard (server verifies with the gateway; returns display data only)
//   DELETE /payments/cards/:id                 (server deletes the token at the gateway as well)
//   POST   /payments/cards/:id/default
//   POST   /payments/upi                       body { vpa }                   -> SavedUpi (server validates the VPA with the gateway first)
//   DELETE /payments/upi/:id
//   POST   /payments/wallets/:providerId/link  -> WalletLink                  (provider OTP / redirect handled server-side)
//   DELETE /payments/wallets/:providerId
// Error bodies: { "message": "customer-friendly text" } — shown to the customer as-is.

const API_URL = (process.env.EXPO_PUBLIC_PAYMENTS_API_URL ?? '').replace(/\/$/, '');
export const IS_LIVE_PAYMENTS = !!API_URL;

async function sessionToken(): Promise<string | null> {
  try {
    const raw = await AsyncStorage.getItem('catterfly:session'); // written by AuthContext
    return raw ? (JSON.parse(raw) as { token?: string }).token ?? null : null;
  } catch {
    return null;
  }
}

async function api<T>(method: 'GET' | 'POST' | 'DELETE', path: string, body?: unknown): Promise<T> {
  const token = await sessionToken();
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new PaymentsError('No connection. Please check your internet and try again.');
  }
  if (!res.ok) {
    let msg = '';
    try {
      msg = String(((await res.json()) as { message?: string }).message ?? '');
    } catch {
      /* ignore */
    }
    throw new PaymentsError(msg || 'Something went wrong. Please try again.');
  }
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

const liveBackend: PaymentsBackend = {
  live: true,
  load: () => api<PaymentsSnapshot>('GET', '/payments/snapshot'),
  async addCard() {
    const session = await api<CardSetupSession>('POST', '/payments/cards/setup');
    const result = await openSecureCardSheet(session); // card is typed into the GATEWAY's UI, never ours
    return api<SavedCard>('POST', '/payments/cards/confirm', { setupId: session.setupId, result });
  },
  removeCard: (_k, id) => api<void>('DELETE', `/payments/cards/${encodeURIComponent(id)}`),
  setDefaultCard: (_k, id) => api<void>('POST', `/payments/cards/${encodeURIComponent(id)}/default`),
  addUpi: (_k, vpa) => api<SavedUpi>('POST', '/payments/upi', { vpa }),
  removeUpi: (_k, id) => api<void>('DELETE', `/payments/upi/${encodeURIComponent(id)}`),
  linkWallet: (_k, providerId) => api<WalletLink>('POST', `/payments/wallets/${encodeURIComponent(providerId)}/link`),
  unlinkWallet: (_k, providerId) => api<void>('DELETE', `/payments/wallets/${encodeURIComponent(providerId)}`),
};

/* ------------------------------------------------------------------ */
/* DEMO backend (development only)                                     */
/* ------------------------------------------------------------------ */
// Keeps ONLY display data (network / last 4 / expiry / masked ids) on the device so the screens can be tried out.
// No card number can ever reach it: `addCard` simulates the gateway sheet and returns a gateway TEST card.

const DEMO_KEY = (k: string) => `catterfly:payments-demo:${k}`;
const DAY = 24 * 60 * 60 * 1000;
const rid = (p: string) => `${p}_${Date.now().toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`;
const wait = (ms = 500) => new Promise<void>((r) => setTimeout(r, ms));

interface DemoSaved {
  cards: SavedCard[];
  upi: SavedUpi[];
  wallets: WalletLink[];
}

// Gateway TEST cards (public sandbox numbers' last-4 only)
const TEST_CARDS: Pick<SavedCard, 'network' | 'last4' | 'issuer'>[] = [
  { network: 'visa', last4: '4242', issuer: 'Demo Bank' },
  { network: 'mastercard', last4: '4444', issuer: 'Demo Bank' },
  { network: 'rupay', last4: '1111', issuer: 'Demo Bank' },
  { network: 'amex', last4: '0005', issuer: 'Demo Bank' },
];

async function readDemo(k: string): Promise<DemoSaved> {
  try {
    const raw = await AsyncStorage.getItem(DEMO_KEY(k));
    if (raw) {
      const v = JSON.parse(raw) as Partial<DemoSaved>;
      return { cards: v.cards ?? [], upi: v.upi ?? [], wallets: v.wallets ?? [] };
    }
  } catch {
    /* ignore */
  }
  return { cards: [], upi: [], wallets: [] };
}
const writeDemo = (k: string, v: DemoSaved) => AsyncStorage.setItem(DEMO_KEY(k), JSON.stringify(v)).catch(() => {});

/** Sample money history so every screen (success / pending / failed / refunded / credits) can be previewed. */
function demoSnapshot(saved: DemoSaved, currency: string): PaymentsSnapshot {
  const now = Date.now();
  const ledger: CreditEntry[] = [
    { id: 'cr3', type: 'debit', amount: 50, currency, note: 'Used on order CT09877', orderId: 'CT09877', at: now - 40 * DAY },
    { id: 'cr2', type: 'refund', amount: 300, currency, note: 'Refund · order CT07714', orderId: 'CT07714', at: now - 12 * DAY, expiresAt: now + 353 * DAY },
    { id: 'cr1', type: 'credit', amount: 500, currency, note: 'Welcome credits', at: now - 90 * DAY, expiresAt: now + 275 * DAY },
  ];
  const balance = ledger.reduce((s, e) => s + (e.type === 'debit' || e.type === 'expiry' ? -e.amount : e.amount), 0);
  const visa = saved.cards[0];
  const cardLbl = visa ? cardLabel(visa) : 'Visa •••• 4242';

  const transactions: PaymentTransaction[] = [
    {
      id: 'demo-fail', orderId: 'CT21044', description: 'Designer Blouse — Boat Neck', amount: 1899, currency, status: 'failed', method: 'upi',
      methodLabel: 'UPI · an•••••@okhdfcbank', createdAt: now - 2 * DAY, gatewayRef: 'pay_DEMO8F2K1',
      failureReason: 'Your bank declined the payment. If money was debited it will be returned automatically within 5–7 working days.',
    },
    {
      id: 'demo-refunded', orderId: 'CT07714', description: 'Kurti — Cotton Straight Cut', amount: 1299, currency, status: 'refunded', method: 'card',
      methodLabel: cardLbl, createdAt: now - 20 * DAY, gatewayRef: 'pay_DEMO3Q9ZA',
      refunds: [
        { id: 'rf_demo1', transactionId: 'demo-refunded', orderId: 'CT07714', amount: 999, currency, status: 'completed', reason: 'Order cancelled before stitching', destination: cardLbl, initiatedAt: now - 15 * DAY, completedAt: now - 10 * DAY, referenceNo: 'ARN 74512309876' },
        { id: 'rf_demo2', transactionId: 'demo-refunded', orderId: 'CT07714', amount: 300, currency, status: 'completed', reason: 'Order cancelled before stitching', destination: 'CATTERFLY Credits', initiatedAt: now - 15 * DAY, completedAt: now - 12 * DAY },
      ],
    },
    {
      id: 'demo-partial', orderId: 'CT05532', description: 'Designer Blouse — Purple Silk', amount: 2499, currency, status: 'partially_refunded', method: 'wallet',
      methodLabel: 'Paytm Wallet', createdAt: now - 6 * DAY, gatewayRef: 'pay_DEMO7L4PW',
      refunds: [
        { id: 'rf_demo3', transactionId: 'demo-partial', orderId: 'CT05532', amount: 500, currency, status: 'processing', reason: 'Fabric changed — price difference', destination: 'Paytm Wallet', initiatedAt: now - 1 * DAY, expectedBy: now + 3 * DAY },
      ],
    },
    {
      id: 'demo-pending', orderId: 'CT21090', description: 'Chudi Made-to-Measure', amount: 3299, currency, status: 'pending', method: 'upi',
      methodLabel: 'UPI · an•••••@okhdfcbank', createdAt: now - 25 * 60 * 1000, gatewayRef: 'pay_DEMO1X5NB',
    },
    {
      id: 'demo-intl', orderId: 'CT04101', description: 'International order (sample, USD)', amount: 45, currency: 'USD', status: 'success', method: 'card',
      methodLabel: 'Mastercard •••• 4444', createdAt: now - 70 * DAY, gatewayRef: 'pay_DEMO9C2UD',
    },
  ];
  return { cards: saved.cards, upi: saved.upi, wallets: saved.wallets, credits: { balance, currency, ledger }, transactions };
}

const demoBackend: PaymentsBackend = {
  live: false,
  async load(k, currency) {
    return demoSnapshot(await readDemo(k), currency);
  },
  async addCard(k) {
    await wait(900); // stands in for the gateway's secure sheet
    const s = await readDemo(k);
    const t = TEST_CARDS[s.cards.length % TEST_CARDS.length];
    const card: SavedCard = { id: rid('tok_demo'), ...t, expMonth: 12, expYear: new Date().getFullYear() + 4, isDefault: s.cards.length === 0, createdAt: Date.now() };
    await writeDemo(k, { ...s, cards: [...s.cards, card] });
    return card;
  },
  async removeCard(k, id) {
    await wait(300);
    const s = await readDemo(k);
    const rest = s.cards.filter((c) => c.id !== id);
    if (rest.length && !rest.some((c) => c.isDefault)) rest[0] = { ...rest[0], isDefault: true };
    await writeDemo(k, { ...s, cards: rest });
  },
  async setDefaultCard(k, id) {
    const s = await readDemo(k);
    await writeDemo(k, { ...s, cards: s.cards.map((c) => ({ ...c, isDefault: c.id === id })) });
  },
  async addUpi(k, vpa) {
    await wait(700); // stands in for the gateway's VPA verification
    const s = await readDemo(k);
    const clean = vpa.trim().toLowerCase();
    if (s.upi.some((u) => u.vpa === clean)) throw new PaymentsError('This UPI ID is already saved.');
    const item: SavedUpi = { id: rid('vpa_demo'), vpa: clean, isDefault: s.upi.length === 0, createdAt: Date.now() };
    await writeDemo(k, { ...s, upi: [...s.upi, item] });
    return item;
  },
  async removeUpi(k, id) {
    await wait(300);
    const s = await readDemo(k);
    const rest = s.upi.filter((u) => u.id !== id);
    if (rest.length && !rest.some((u) => u.isDefault)) rest[0] = { ...rest[0], isDefault: true };
    await writeDemo(k, { ...s, upi: rest });
  },
  async linkWallet(k, providerId) {
    await wait(800);
    const s = await readDemo(k);
    const w: WalletLink = { providerId, linkedAs: '+91 ••••••4321', linkedAt: Date.now() };
    await writeDemo(k, { ...s, wallets: [...s.wallets.filter((x) => x.providerId !== providerId), w] });
    return w;
  },
  async unlinkWallet(k, providerId) {
    await wait(300);
    const s = await readDemo(k);
    await writeDemo(k, { ...s, wallets: s.wallets.filter((w) => w.providerId !== providerId) });
  },
};

export const paymentsBackend: PaymentsBackend = IS_LIVE_PAYMENTS ? liveBackend : demoBackend;