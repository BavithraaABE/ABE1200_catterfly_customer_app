// LOCATION: src/contexts/PaymentsHubContext.tsx   (NEW FILE)
// State for the Payments section (Profile → Payments): saved cards / UPI / wallets, CATTERFLY Credits, payment history
// and refunds, plus the business-configurable currency + method settings (lib/paymentConfig.ts).
//
// NOT the same as PaymentContext.tsx (that one runs a single checkout payment). This one is the customer's payment
// "vault + ledger". Data comes from lib/paymentGateway.ts (live backend, or demo data while no backend URL is set).
// Card numbers never pass through here — see the security notes in lib/paymentGateway.ts.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from './AuthContext';
import { useOrders } from './OrderContext';
import {
  DEFAULT_PAYMENT_CONFIG,
  PAYMENT_CONFIG_REFRESH_MS,
  approxInDefault,
  fetchAdminPaymentConfig,
  formatMoney,
  resolveConfig,
  type MoneyOptions,
  type PaymentConfig,
} from '../lib/paymentConfig';
import {
  PaymentsError,
  isValidVpa,
  paymentsBackend,
  type CreditsAccount,
  type MethodKind,
  type PaymentTransaction,
  type PaymentsSnapshot,
  type Refund,
  type SavedCard,
  type SavedUpi,
  type WalletLink,
} from '../lib/paymentGateway';
import type { Order } from '../types';

const CONFIG_CACHE_KEY = 'catterfly:payment-config';

/* ---- demo mode only: turn the customer's orders into payment rows so the history is coherent with My Orders ---- */
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

function parseOrderDate(s?: string): number {
  if (!s) return Date.now();
  const m = /^(\d{1,2})\s+([A-Za-z]{3})[A-Za-z]*\s+(\d{4})$/.exec(s.trim());
  if (m) {
    const mi = MONTHS.indexOf(m[2].toLowerCase());
    return new Date(Number(m[3]), mi < 0 ? 0 : mi, Number(m[1]), 12).getTime();
  }
  const t = Date.parse(s);
  return Number.isNaN(t) ? Date.now() : t;
}

function methodKind(label?: string): MethodKind {
  const l = (label ?? '').toLowerCase();
  if (l.includes('upi')) return 'upi';
  if (l.includes('card')) return 'card';
  if (l.includes('wallet')) return 'wallet';
  if (l.includes('net banking')) return 'netbanking';
  return 'other';
}

function ordersToTransactions(orders: Order[], currency: string): PaymentTransaction[] {
  return orders.map((o): PaymentTransaction => {
    const paid = o.paymentStatus !== 'pending'; // undefined = old order = paid
    return {
      id: `ord-${o.id}`,
      orderId: o.id,
      description: o.designName,
      amount: o.amount,
      currency,
      status: paid ? 'success' : 'pending',
      method: methodKind(o.paymentMethod),
      methodLabel: o.paymentMethod ?? (paid ? 'Online payment' : 'Awaiting payment'),
      createdAt: parseOrderDate(paid ? o.paidOn ?? o.placedOn : o.placedOn),
    };
  });
}

/* ------------------------------------------------------------------ */

interface PaymentsHubState {
  config: PaymentConfig;
  /** false = demo data (no EXPO_PUBLIC_PAYMENTS_API_URL) */
  isLive: boolean;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;

  cards: SavedCard[];
  upi: SavedUpi[];
  /** linked wallets only */
  wallets: WalletLink[];
  credits: CreditsAccount;
  /** newest first */
  transactions: PaymentTransaction[];
  /** every refund across all transactions, newest first */
  refunds: Refund[];
  getTransaction: (id: string) => PaymentTransaction | undefined;

  addCard: () => Promise<SavedCard>;
  removeCard: (id: string) => Promise<void>;
  setDefaultCard: (id: string) => Promise<void>;
  addUpi: (vpa: string) => Promise<SavedUpi>;
  removeUpi: (id: string) => Promise<void>;
  linkWallet: (providerId: string) => Promise<WalletLink>;
  unlinkWallet: (providerId: string) => Promise<void>;

  /** Formats money in the business' configured style (symbol / code, digits grouping, decimals). */
  fmt: (amount: number, currency?: string, opts?: MoneyOptions) => string;
  /** "≈ ₹…" hint for a foreign-currency amount ('' when not applicable). */
  approx: (amount: number, currency: string) => string;
}

const PaymentsHubContext = createContext<PaymentsHubState | undefined>(undefined);

const EMPTY: PaymentsSnapshot = { cards: [], upi: [], wallets: [], credits: { balance: 0, currency: 'INR', ledger: [] }, transactions: [] };

/** Guards against a backend that omits a list. */
function normalise(s: Partial<PaymentsSnapshot> | null | undefined, currency: string): PaymentsSnapshot {
  return {
    cards: s?.cards ?? [],
    upi: s?.upi ?? [],
    wallets: s?.wallets ?? [],
    credits: s?.credits ?? { balance: 0, currency, ledger: [] },
    transactions: s?.transactions ?? [],
  };
}

export function PaymentsHubProvider({ children }: { children: ReactNode }) {
  const { phone } = useAuth();
  const { orders } = useOrders();
  const customerKey = phone ?? 'guest';

  const [config, setConfig] = useState<PaymentConfig>(DEFAULT_PAYMENT_CONFIG);
  const [snapshot, setSnapshot] = useState<PaymentsSnapshot>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const configRef = useRef(config);
  configRef.current = config;
  const keyRef = useRef(customerKey);
  keyRef.current = customerKey;

  /* ---- business config: cached copy first, then live; refreshed every few minutes ---- */
  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(CONFIG_CACHE_KEY)
      .then((raw) => {
        if (!raw || cancelled) return;
        setConfig(resolveConfig(JSON.parse(raw)));
      })
      .catch(() => {});

    const load = () =>
      fetchAdminPaymentConfig()
        .then((c) => {
          if (!c || cancelled) return;
          setConfig(c);
          AsyncStorage.setItem(CONFIG_CACHE_KEY, JSON.stringify(c)).catch(() => {});
        })
        .catch((e) => console.warn('[payments] could not load Admin payment config — using last good copy', e));

    load();
    const t = setInterval(load, PAYMENT_CONFIG_REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, []);

  /* ---- customer data ---- */
  const load = useCallback(async (silent: boolean) => {
    const key = keyRef.current;
    if (!silent) setLoading(true);
    try {
      const s = await paymentsBackend.load(key, configRef.current.currency.default);
      if (keyRef.current !== key) return; // customer changed while loading
      setSnapshot(normalise(s, configRef.current.currency.default));
      setError(null);
    } catch (e) {
      if (keyRef.current !== key) return;
      setError(e instanceof Error ? e.message : 'Could not load your payment details.');
    } finally {
      if (!silent && keyRef.current === key) setLoading(false);
    }
  }, []);

  useEffect(() => {
    setSnapshot(EMPTY);
    void load(false);
  }, [customerKey, load]);

  const refresh = useCallback(() => load(false), [load]);

  /* ---- actions: the backend/gateway does the work, then we re-read the truth ---- */
  const addCard = useCallback(async () => {
    const m = configRef.current.methods.cards;
    if (!m.enabled) throw new PaymentsError('Saving cards is not available right now.');
    if (snapshot.cards.length >= m.maxSaved) throw new PaymentsError(`You can save up to ${m.maxSaved} cards. Remove one to add another.`);
    const card = await paymentsBackend.addCard(keyRef.current);
    if (m.networks.length && !m.networks.includes(card.network.toLowerCase())) {
      await paymentsBackend.removeCard(keyRef.current, card.id).catch(() => {});
      await load(true);
      throw new PaymentsError('This card network is not supported. Please use a different card.');
    }
    await load(true);
    return card;
  }, [snapshot.cards.length, load]);

  const removeCard = useCallback(async (id: string) => {
    await paymentsBackend.removeCard(keyRef.current, id);
    await load(true);
  }, [load]);

  const setDefaultCard = useCallback(async (id: string) => {
    await paymentsBackend.setDefaultCard(keyRef.current, id);
    await load(true);
  }, [load]);

  const addUpi = useCallback(async (vpa: string) => {
    const m = configRef.current.methods.upi;
    if (!m.enabled) throw new PaymentsError('Saving UPI IDs is not available right now.');
    if (!isValidVpa(vpa)) throw new PaymentsError('Enter a valid UPI ID, like name@bank.');
    if (snapshot.upi.length >= m.maxSaved) throw new PaymentsError(`You can save up to ${m.maxSaved} UPI IDs. Remove one to add another.`);
    const item = await paymentsBackend.addUpi(keyRef.current, vpa.trim());
    await load(true);
    return item;
  }, [snapshot.upi.length, load]);

  const removeUpi = useCallback(async (id: string) => {
    await paymentsBackend.removeUpi(keyRef.current, id);
    await load(true);
  }, [load]);

  const linkWallet = useCallback(async (providerId: string) => {
    const m = configRef.current.methods.wallets;
    if (!m.enabled || !m.providers.some((p) => p.id === providerId && p.enabled)) throw new PaymentsError('This wallet is not available right now.');
    const w = await paymentsBackend.linkWallet(keyRef.current, providerId);
    await load(true);
    return w;
  }, [load]);

  const unlinkWallet = useCallback(async (providerId: string) => {
    await paymentsBackend.unlinkWallet(keyRef.current, providerId);
    await load(true);
  }, [load]);

  /* ---- derived ---- */
  const transactions = useMemo(() => {
    const server = snapshot.transactions;
    const known = new Set(server.map((t) => t.orderId).filter(Boolean));
    // demo mode: add the customer's own orders (live mode: the server is the single source of truth)
    const derived = paymentsBackend.live ? [] : ordersToTransactions(orders, config.currency.default).filter((t) => !known.has(t.orderId));
    return [...server, ...derived].sort((a, b) => b.createdAt - a.createdAt);
  }, [snapshot.transactions, orders, config.currency.default]);

  const refunds = useMemo(
    () => transactions.flatMap((t) => t.refunds ?? []).sort((a, b) => b.initiatedAt - a.initiatedAt),
    [transactions],
  );

  const getTransaction = useCallback((id: string) => transactions.find((t) => t.id === id), [transactions]);

  const fmt = useCallback(
    (amount: number, currency?: string, opts?: MoneyOptions) => formatMoney(amount, currency ?? config.currency.default, config, opts),
    [config],
  );
  const approx = useCallback((amount: number, currency: string) => approxInDefault(amount, currency, config), [config]);

  const value = useMemo<PaymentsHubState>(
    () => ({
      config,
      isLive: paymentsBackend.live,
      loading,
      error,
      refresh,
      cards: snapshot.cards,
      upi: snapshot.upi,
      wallets: snapshot.wallets,
      credits: snapshot.credits,
      transactions,
      refunds,
      getTransaction,
      addCard,
      removeCard,
      setDefaultCard,
      addUpi,
      removeUpi,
      linkWallet,
      unlinkWallet,
      fmt,
      approx,
    }),
    [config, loading, error, refresh, snapshot, transactions, refunds, getTransaction, addCard, removeCard, setDefaultCard, addUpi, removeUpi, linkWallet, unlinkWallet, fmt, approx],
  );

  return <PaymentsHubContext.Provider value={value}>{children}</PaymentsHubContext.Provider>;
}

export function usePaymentsHub() {
  const ctx = useContext(PaymentsHubContext);
  if (!ctx) throw new Error('usePaymentsHub must be used within PaymentsHubProvider');
  return ctx;
}