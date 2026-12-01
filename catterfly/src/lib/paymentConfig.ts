// LOCATION: src/lib/paymentConfig.ts   (NEW FILE)
// PAYMENTS & CURRENCIES — BUSINESS-CONFIGURABLE SETTINGS.
// Everything the business may want to change without shipping a new app build lives in ONE JSON-friendly object
// (PaymentConfig): which currencies are supported / payable, how amounts are displayed, which payment options are
// switched on, the saved-method limits and the wallet providers. DEFAULT_PAYMENT_CONFIG is used until the Admin Panel
// publishes its own copy; whatever the Admin publishes is deep-merged over these defaults, so it only has to send the
// values it wants to change (same approach as membership_rules).
//
// Backend (same Supabase project as the other rules — EXPO_PUBLIC_SUPABASE_URL / _ANON_KEY):
//   table  payment_config   ( id int primary key default 1,  config jsonb not null,  updated_at timestamptz default now() )
//   row id = 1 holds the published config; the anon role needs SELECT only. (No secrets belong in this table.)
// If the table / keys are missing or the call fails, the last good copy (cached on the device) or the defaults are used.

export type PaymentProvider = 'razorpay' | 'stripe' | 'cashfree' | 'payu' | 'other';

export interface CurrencyRule {
  /** ISO 4217 code, e.g. 'INR' */
  code: string;
  name: string;
  /** shown before the number, e.g. '₹' */
  symbol: string;
  /** BCP-47 locale used for digit grouping, e.g. 'en-IN' -> 1,00,000 · 'en-US' -> 100,000 */
  locale: string;
  /** minor-unit digits: 2 for INR/USD, 0 for JPY, 3 for KWD */
  decimals: number;
  /** false = the currency is hidden everywhere in the app (old transactions in it are still shown with its code) */
  enabled: boolean;
  /** true = the customer may PAY in this currency (checkout should only offer payable + enabled currencies) */
  payable: boolean;
  /** How many units of the DEFAULT currency one unit of this currency is worth (used only for the "≈" hint). */
  rateToDefault?: number;
}

export interface WalletProviderRule {
  id: string;
  name: string;
  enabled: boolean;
}

export interface PaymentConfig {
  gateway: {
    provider: PaymentProvider;
    /** name shown in the "handled securely by …" note */
    displayName: string;
  };
  currency: {
    /** the business' base currency — must exist in `list` and be enabled */
    default: string;
    list: CurrencyRule[];
    /** 'symbol' -> ₹1,499 · 'code' -> INR 1,499 · 'symbol_code' -> ₹1,499 INR */
    display: 'symbol' | 'code' | 'symbol_code';
    /** true -> ₹1,499 instead of ₹1,499.00 when there are no paise */
    hideZeroDecimals: boolean;
    /** true -> for a foreign-currency amount also show "≈ ₹…" (needs `rateToDefault`) */
    showApproxInDefault: boolean;
  };
  methods: {
    cards: { enabled: boolean; maxSaved: number; networks: string[] };
    upi: { enabled: boolean; maxSaved: number };
    wallets: { enabled: boolean; providers: WalletProviderRule[] };
    credits: { enabled: boolean; currency: string };
    history: { enabled: boolean };
    /** Refund Details only appear where a refund exists, and only while this is on */
    refunds: { enabled: boolean };
  };
}

export const DEFAULT_PAYMENT_CONFIG: PaymentConfig = {
  gateway: { provider: 'razorpay', displayName: 'our payment partner' },
  currency: {
    default: 'INR',
    display: 'symbol',
    hideZeroDecimals: true,
    showApproxInDefault: true,
    list: [
      { code: 'INR', name: 'Indian Rupee', symbol: '₹', locale: 'en-IN', decimals: 2, enabled: true, payable: true },
      { code: 'USD', name: 'US Dollar', symbol: '$', locale: 'en-US', decimals: 2, enabled: false, payable: false, rateToDefault: 83 },
      { code: 'GBP', name: 'British Pound', symbol: '£', locale: 'en-GB', decimals: 2, enabled: false, payable: false, rateToDefault: 105 },
      { code: 'AED', name: 'UAE Dirham', symbol: 'AED', locale: 'en-AE', decimals: 2, enabled: false, payable: false, rateToDefault: 22.6 },
    ],
  },
  methods: {
    cards: { enabled: true, maxSaved: 5, networks: ['visa', 'mastercard', 'rupay', 'amex'] },
    upi: { enabled: true, maxSaved: 3 },
    wallets: {
      enabled: true,
      providers: [
        { id: 'paytm', name: 'Paytm Wallet', enabled: true },
        { id: 'phonepe', name: 'PhonePe Wallet', enabled: true },
        { id: 'amazonpay', name: 'Amazon Pay', enabled: true },
        { id: 'mobikwik', name: 'MobiKwik', enabled: false },
      ],
    },
    credits: { enabled: true, currency: 'INR' },
    history: { enabled: true },
    refunds: { enabled: true },
  },
};

/* ------------------------------------------------------------------ */
/* Merge / sanitise                                                    */
/* ------------------------------------------------------------------ */

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** Deep-merge `patch` over `base`. Wrong-typed values in `patch` are ignored; arrays are replaced as a whole. */
export function mergeConfig<T>(base: T, patch: unknown): T {
  if (!isObj(base) || !isObj(patch)) return base;
  const out: Record<string, unknown> = { ...base };
  for (const k of Object.keys(base)) {
    const b = (base as Record<string, unknown>)[k];
    const p = patch[k];
    if (p === undefined || p === null) continue;
    if (isObj(b)) out[k] = mergeConfig(b, p);
    else if (Array.isArray(b)) {
      if (Array.isArray(p)) out[k] = p;
    } else if (typeof b === typeof p) out[k] = p;
  }
  return out as T;
}

/** Makes sure a published config can never leave the app without a usable default currency. */
export function sanitizeConfig(cfg: PaymentConfig): PaymentConfig {
  const list = cfg.currency.list.filter((c) => c && typeof c.code === 'string' && c.code.length > 0);
  const defaultOk = list.some((c) => c.code === cfg.currency.default && c.enabled);
  if (defaultOk) return { ...cfg, currency: { ...cfg.currency, list } };
  const fallback = list.find((c) => c.enabled) ?? DEFAULT_PAYMENT_CONFIG.currency.list[0];
  return {
    ...cfg,
    currency: { ...cfg.currency, list: list.some((c) => c.code === fallback.code) ? list : [fallback, ...list], default: fallback.code },
  };
}

export function resolveConfig(patch: unknown): PaymentConfig {
  return sanitizeConfig(mergeConfig(DEFAULT_PAYMENT_CONFIG, patch));
}

/* ------------------------------------------------------------------ */
/* Admin fetch                                                         */
/* ------------------------------------------------------------------ */

const BASE_URL = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').replace(/\/$/, '');
const ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';
export const IS_LIVE_PAYMENT_CONFIG = !!(BASE_URL && ANON_KEY);
export const PAYMENT_CONFIG_REFRESH_MS = 5 * 60 * 1000;

/** Published Admin config merged over the defaults. Returns null when the Admin copy can't be reached. */
export async function fetchAdminPaymentConfig(): Promise<PaymentConfig | null> {
  if (!IS_LIVE_PAYMENT_CONFIG) return null;
  const res = await fetch(`${BASE_URL}/rest/v1/payment_config?select=config&id=eq.1`, {
    headers: { apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}` },
  });
  if (!res.ok) throw new Error(`payment_config ${res.status}`);
  const rows = (await res.json()) as { config?: unknown }[];
  if (!rows.length || !rows[0].config) return null;
  return resolveConfig(rows[0].config);
}

/* ------------------------------------------------------------------ */
/* Currency helpers                                                    */
/* ------------------------------------------------------------------ */

export const findCurrency = (cfg: PaymentConfig, code: string) => cfg.currency.list.find((c) => c.code === code);

/** Currencies the customer can currently pay in (use this at checkout). */
export const payableCurrencies = (cfg: PaymentConfig) => cfg.currency.list.filter((c) => c.enabled && c.payable);

/** Currencies that are switched on for display. */
export const enabledCurrencies = (cfg: PaymentConfig) => cfg.currency.list.filter((c) => c.enabled);

function formatNumber(n: number, locale: string, digits: number): string {
  try {
    return n.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  } catch {
    return n.toFixed(digits);
  }
}

export interface MoneyOptions {
  /** 'always' -> +₹100 for positive amounts too (credits ledger). Negative amounts always get '-'. */
  sign?: 'always' | 'auto';
  /** show "≈ ₹…" after a foreign-currency amount (defaults to the config flag) */
  approx?: boolean;
}

/** Formats an amount (decimal major units, e.g. 1499.5) in the given currency, following the business' display rules. */
export function formatMoney(amount: number, code: string, cfg: PaymentConfig, opts: MoneyOptions = {}): string {
  const rule = findCurrency(cfg, code);
  const decimals = rule?.decimals ?? 2;
  const abs = Math.abs(Number.isFinite(amount) ? amount : 0);
  const whole = Math.abs(abs - Math.round(abs)) < 1e-9;
  const digits = cfg.currency.hideZeroDecimals && whole ? 0 : decimals;
  const num = formatNumber(abs, rule?.locale ?? 'en-IN', digits);
  const symbolRaw = rule?.symbol ?? code;
  const symbol = /^[A-Za-z]+$/.test(symbolRaw) ? `${symbolRaw} ` : symbolRaw; // 'AED 100', '₹100'
  const mode = cfg.currency.display;
  const body = mode === 'code' ? `${code} ${num}` : mode === 'symbol_code' ? `${symbol}${num} ${code}` : `${symbol}${num}`;
  const sign = amount < 0 ? '-' : opts.sign === 'always' && abs > 0 ? '+' : '';
  return sign + body;
}

/** Amount converted into the default currency, or null when no rate is configured / already the default currency. */
export function convertToDefault(amount: number, code: string, cfg: PaymentConfig): number | null {
  if (code === cfg.currency.default) return null;
  const rate = findCurrency(cfg, code)?.rateToDefault;
  return rate && rate > 0 ? amount * rate : null;
}

/** "≈ ₹8,300" hint for a foreign-currency amount, or '' when it does not apply. */
export function approxInDefault(amount: number, code: string, cfg: PaymentConfig): string {
  if (!cfg.currency.showApproxInDefault) return '';
  const v = convertToDefault(amount, code, cfg);
  return v === null ? '' : `≈ ${formatMoney(v, cfg.currency.default, cfg)}`;
}