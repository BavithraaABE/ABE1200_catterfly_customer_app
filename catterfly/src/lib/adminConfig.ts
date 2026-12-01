// LOCATION: src/lib/adminConfig.ts   (NEW file)
// Admin-managed PRICING for the customer app (acceptance criterion 20: "Admin can manage … pricing …").
// Same pattern as lib/paymentConfig.ts / membership_rules: the Admin app publishes one JSON row, the customer app only READS it,
// deep-merges it over the defaults below, and keeps the last good copy on the device.
//
//   table  pricing_config   ( id int primary key default 1,  config jsonb not null,  updated_at timestamptz default now() )
//   row id = 1, config e.g.  { "stitching": 350, "delivery": 60, "repVisit": 0, "gstRate": 0.05 }      (anon role: SELECT only)
//
// Env (same project as the catalogue): EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY, optional EXPO_PUBLIC_PRICING_TABLE.
// Until those are set (or if the call fails and nothing is cached) the defaults below apply — exactly the values the app used before.
import { useSyncExternalStore } from 'react';

const BASE_URL = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').replace(/\/$/, '');
const ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';
export const PRICING_TABLE = process.env.EXPO_PUBLIC_PRICING_TABLE ?? 'pricing_config';
export const IS_LIVE_ADMIN = !!(BASE_URL && ANON_KEY);

/** Small REST helper shared by the Admin-driven contexts (offers, service areas, pricing). */
export async function fetchAdminTable(table: string, query = 'select=*'): Promise<Record<string, any>[]> {
  const res = await fetch(`${BASE_URL}/rest/v1/${table}?${query}`, {
    headers: { apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}`, 'Cache-Control': 'no-cache' },
  });
  if (!res.ok) throw new Error(`${table} HTTP ${res.status}`);
  return (await res.json()) as Record<string, any>[];
}

export interface PricingConfig {
  /** ₹ per stitched garment */
  stitching: number;
  /** ₹ per order (0 = Free) */
  delivery: number;
  /** ₹ for a doorstep Representative visit (0 = Free) */
  repVisit: number;
  /** GST fraction treated as INCLUDED in the price (0.05 = 5%) */
  gstRate: number;
}

export const DEFAULT_PRICING: PricingConfig = { stitching: 0, delivery: 0, repVisit: 0, gstRate: 0.05 };

/**
 * The live charges. This is ONE shared object that is updated in place, so every existing `PRICING.stitching` read
 * (lib/orderSummary.ts, lib/cartItems.ts, CartItemCards…) keeps working with no other change.
 */
export const PRICING: PricingConfig = { ...DEFAULT_PRICING };

let version = 0;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};

const money = (v: unknown, fallback: number) => (typeof v === 'number' || typeof v === 'string') && Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : fallback;

/** Validates what Admin sent (bad / missing values keep the default) and updates PRICING. Returns true when anything changed. */
export function applyPricing(raw: unknown): boolean {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  let gst = money(r.gstRate ?? r.gst_rate, DEFAULT_PRICING.gstRate);
  if (gst > 1) gst = gst / 100; // Admin typed 5 meaning 5%
  if (gst >= 1) gst = DEFAULT_PRICING.gstRate;
  const next: PricingConfig = {
    stitching: money(r.stitching, DEFAULT_PRICING.stitching),
    delivery: money(r.delivery, DEFAULT_PRICING.delivery),
    repVisit: money(r.repVisit ?? r.rep_visit, DEFAULT_PRICING.repVisit),
    gstRate: gst,
  };
  const changed = (Object.keys(next) as (keyof PricingConfig)[]).some((k) => next[k] !== PRICING[k]);
  if (changed) {
    Object.assign(PRICING, next);
    version += 1;
    listeners.forEach((l) => l());
  }
  return changed;
}

/** Re-renders the calling component whenever Admin pricing changes (used by useOrderSummary so Cart / Checkout totals follow it live). */
export function usePricingVersion(): number {
  return useSyncExternalStore(subscribe, () => version, () => version);
}