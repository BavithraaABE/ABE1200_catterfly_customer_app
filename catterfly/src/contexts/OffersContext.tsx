// LOCATION: src/contexts/OffersContext.tsx   (REPLACE the existing file)
// CHANGE (criterion 20 · Admin offers): offers now come from the Admin app. Table `offers` (anon role: SELECT only):
//   id text · title text · description text · code text · is_active bool · flash bool · expires_at timestamptz · starts_at timestamptz
//   kind text ('percent' | 'flat' | 'freeship') · value numeric · min_order numeric · category_word text   (what the code is worth -> lib/offerRules.ts)
// Re-fetched every 5 minutes and when the app returns to the foreground; the last good copy (<= 6 h old) is kept on the device.
// Connected to Admin (EXPO_PUBLIC_SUPABASE_*): ONLY Admin's offers exist — if they can't be loaded and nothing recent is cached there are
//   simply no offers (the demo codes below are never offered, so an un-published code can't discount a real order).
// Not connected (DEV): the demo offers below are used exactly as before.
// NEEDS: src/lib/adminConfig.ts (new), src/lib/offerRules.ts (updated).
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Offer } from '../types';
import { fetchAdminTable, IS_LIVE_ADMIN } from '../lib/adminConfig';
import { setOfferRules, type OfferKind, type OfferRule } from '../lib/offerRules';

interface OffersState {
  offers: Offer[];
  appliedCode: string | null;
  applyCode: (code: string) => { success: boolean; message: string };
  clearCode: () => void;
}

const OffersContext = createContext<OffersState | undefined>(undefined);

const HOUR = 60 * 60 * 1000;
const CACHE_KEY = 'catterfly:offers';
const CACHE_MAX_AGE = 6 * HOUR;
const REFRESH_EVERY_MS = 5 * 60 * 1000;

/** Built when the provider mounts so the demo countdowns always have time left. Used ONLY when the app is not connected to Admin (DEV). */
const buildOffers = (now: number): Offer[] => [
  { id: 'f1', title: 'Flash Sale · 15% OFF', description: 'On any blouse order', code: 'FLASH15', flash: true, expiresAt: now + 5 * HOUR },
  { id: 'f2', title: 'Flash · ₹300 OFF', description: 'On orders above ₹2,999', code: 'FLASH300', flash: true, expiresAt: now + 26 * HOUR },
  { id: 'o1', title: 'Flat 10% OFF', description: 'On orders above ₹1,499', code: 'CAT10' },
  { id: 'o2', title: '₹200 OFF', description: 'On orders above ₹2,499', code: 'SAVE200' },
  { id: 'o3', title: 'Free Delivery', description: 'On all prepaid orders', code: 'FREESHIP', applied: true },
];

interface LiveOffers {
  offers: Offer[];
  rules: OfferRule[];
}

const asKind = (k: unknown): OfferKind => (k === 'flat' || k === 'freeship' ? k : 'percent');
const ms = (v: unknown): number | undefined => {
  const t = v ? Date.parse(String(v)) : NaN;
  return Number.isFinite(t) ? t : undefined;
};

/** ONE row of the Admin `offers` table -> an Offer + its value rule. Rows that are inactive, not started yet or already expired are skipped. */
export function mapOfferRow(r: Record<string, any>, now = Date.now()): { offer: Offer; rule: OfferRule } | null {
  if (!r || !r.code || !r.title) return null;
  if (r.is_active === false) return null;
  const starts = ms(r.starts_at);
  const expires = ms(r.expires_at);
  if (starts && starts > now) return null;
  if (expires && expires <= now) return null;
  const code = String(r.code).trim().toUpperCase();
  return {
    offer: { id: String(r.id ?? code), title: String(r.title), description: String(r.description ?? ''), code, flash: !!r.flash, expiresAt: expires },
    rule: {
      code,
      kind: asKind(r.kind),
      value: Number.isFinite(Number(r.value)) ? Math.max(0, Number(r.value)) : 0,
      minOrder: Number.isFinite(Number(r.min_order)) ? Math.max(0, Number(r.min_order)) : 0,
      categoryWord: r.category_word ? String(r.category_word).toLowerCase() : undefined,
    },
  };
}

export function OffersProvider({ children }: { children: ReactNode }) {
  const [appliedCode, setAppliedCode] = useState<string | null>(null);
  const demo = useMemo(() => buildOffers(Date.now()), []);
  const [live, setLive] = useState<LiveOffers | null>(null);

  const adopt = useCallback((next: LiveOffers) => {
    setOfferRules(next.rules); // values first, so an offer is never listed without its rule
    setLive(next);
  }, []);

  const load = useCallback(async () => {
    if (!IS_LIVE_ADMIN) return;
    try {
      const rows = await fetchAdminTable('offers', 'select=*&is_active=eq.true&order=created_at.desc');
      const mapped = rows.map((r) => mapOfferRow(r)).filter((x): x is NonNullable<ReturnType<typeof mapOfferRow>> => !!x);
      const next: LiveOffers = { offers: mapped.map((m) => m.offer), rules: mapped.map((m) => m.rule) };
      adopt(next);
      AsyncStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), ...next })).catch(() => {});
    } catch (e) {
      console.warn('[offers] refresh failed — keeping the last good copy', e);
    }
  }, [adopt]);

  useEffect(() => {
    if (!IS_LIVE_ADMIN) return;
    AsyncStorage.getItem(CACHE_KEY)
      .then((raw) => {
        if (!raw) return;
        const c = JSON.parse(raw) as { at: number } & LiveOffers;
        if (Date.now() - c.at <= CACHE_MAX_AGE) adopt({ offers: c.offers, rules: c.rules });
      })
      .catch(() => {})
      .finally(() => void load());
    const tick = setInterval(() => void load(), REFRESH_EVERY_MS);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') void load();
    });
    return () => {
      clearInterval(tick);
      sub.remove();
    };
  }, [adopt, load]);

  // connected to Admin: only Admin's offers (none until they load); DEV: the demo set
  const OFFERS = useMemo<Offer[]>(() => (IS_LIVE_ADMIN ? live?.offers ?? [] : demo), [live, demo]);

  // an applied code that Admin has since switched off / that has expired no longer applies
  useEffect(() => {
    if (appliedCode && live && !OFFERS.some((o) => o.code === appliedCode)) setAppliedCode(null);
  }, [appliedCode, live, OFFERS]);

  const applyCode = (code: string) => {
    const offer = OFFERS.find((o) => o.code.toLowerCase() === code.trim().toLowerCase());
    if (!offer) return { success: false, message: 'This code is not valid. Please check and try again.' };
    if (offer.expiresAt && offer.expiresAt <= Date.now()) return { success: false, message: 'This flash offer has ended.' };
    setAppliedCode(offer.code);
    return { success: true, message: `${offer.title} applied successfully.` };
  };

  const clearCode = () => setAppliedCode(null);

  return <OffersContext.Provider value={{ offers: OFFERS, appliedCode, applyCode, clearCode }}>{children}</OffersContext.Provider>;
}

export function useOffers() {
  const ctx = useContext(OffersContext);
  if (!ctx) throw new Error('useOffers must be used within OffersProvider');
  return ctx;
}