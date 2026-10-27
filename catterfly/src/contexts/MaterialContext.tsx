// LOCATION: src/contexts/MaterialContext.tsx   (NEW file)
// Live Material Catalogue + inventory, with one rule: the customer never sees a stale material.
//  * re-fetched every minute, whenever the app comes to the foreground, and on demand (refresh / verifyMaterial)
//  * if the live list can't be loaded AND the last good copy is older than MAX_STALE_MS, NOTHING is shown (retry state)
//  * quantity <= 0 => "Out of Stock" automatically and the material cannot be selected
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Alert, AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchMaterials, IS_LIVE_CATALOGUE, isSelectable, MAX_STALE_MS, REFRESH_EVERY_MS, type Material } from '../lib/materialCatalogue';

const CACHE_KEY = 'catterfly:materials';

export type MaterialStatus = 'loading' | 'ready' | 'unavailable';
export type VerifyResult = { ok: true; material: Material } | { ok: false; reason: 'out_of_stock' | 'removed' | 'unavailable'; material?: Material };

interface MaterialState {
  /** Materials safe to show right now (empty when the catalogue is loading/unavailable). */
  materials: Material[];
  status: MaterialStatus;
  refresh: () => Promise<void>;
  getMaterial: (id: string | undefined) => Material | undefined;
  /** true only if the material exists in the current live list and has stock. */
  isMaterialAvailable: (id: string | undefined) => boolean;
  /** Forces a fresh fetch and checks one material. Use right before committing to an order. */
  verifyMaterial: (id: string) => Promise<VerifyResult>;
  /** verifyMaterial + a customer-facing alert when it fails. Resolves true when the order may continue. */
  ensureInStock: (id: string | undefined) => Promise<boolean>;
}

const MaterialContext = createContext<MaterialState | undefined>(undefined);

export function MaterialProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<Material[]>([]);
  const [fetchedAt, setFetchedAt] = useState<number | null>(null);
  const [loaded, setLoaded] = useState(false); // first fetch attempt finished
  const [now, setNow] = useState(Date.now());
  const inFlight = useRef<Promise<Material[] | null> | null>(null);

  const load = useCallback((): Promise<Material[] | null> => {
    if (inFlight.current) return inFlight.current;
    const p = fetchMaterials()
      .then((m) => {
        setList(m);
        setFetchedAt(Date.now());
        AsyncStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), list: m })).catch(() => {});
        return m;
      })
      .catch((e) => {
        console.warn('[materials] refresh failed', e);
        return null;
      })
      .finally(() => {
        setLoaded(true);
        inFlight.current = null;
      });
    inFlight.current = p;
    return p;
  }, []);

  // Paint instantly from the last good copy (if recent enough), then fetch.
  useEffect(() => {
    if (!IS_LIVE_CATALOGUE) console.warn('[materials] EXPO_PUBLIC_SUPABASE_URL / _ANON_KEY not set — using the DEV sample list (all in stock).');
    AsyncStorage.getItem(CACHE_KEY)
      .then((raw) => {
        if (!raw) return;
        const c = JSON.parse(raw) as { at: number; list: Material[] };
        if (Date.now() - c.at <= MAX_STALE_MS) {
          setList((prev) => (prev.length ? prev : c.list));
          setFetchedAt((prev) => prev ?? c.at);
        }
      })
      .catch(() => {})
      .finally(() => void load());
  }, [load]);

  useEffect(() => {
    const tick = setInterval(() => {
      setNow(Date.now());
      void load();
    }, REFRESH_EVERY_MS);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') {
        setNow(Date.now());
        void load();
      }
    });
    return () => {
      clearInterval(tick);
      sub.remove();
    };
  }, [load]);

  // Staleness check also runs between fetches.
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(t);
  }, []);

  const fresh = fetchedAt !== null && now - fetchedAt <= MAX_STALE_MS;
  const status: MaterialStatus = fresh ? 'ready' : loaded ? 'unavailable' : 'loading';
  const materials = useMemo(() => (fresh ? list : []), [fresh, list]);

  const getMaterial = useCallback((id: string | undefined) => (id ? materials.find((m) => m.id === id) : undefined), [materials]);
  const isMaterialAvailable = useCallback((id: string | undefined) => {
    const m = id ? materials.find((x) => x.id === id) : undefined;
    return !!m && isSelectable(m);
  }, [materials]);

  const verifyMaterial = useCallback(async (id: string): Promise<VerifyResult> => {
    const latest = await load();
    if (!latest) return { ok: false, reason: 'unavailable' };
    const m = latest.find((x) => x.id === id);
    if (!m) return { ok: false, reason: 'removed' };
    if (!isSelectable(m)) return { ok: false, reason: 'out_of_stock', material: m };
    return { ok: true, material: m };
  }, [load]);

  const ensureInStock = useCallback(async (id: string | undefined) => {
    if (!id) return true; // catalogue designs without a chosen material
    const r = await verifyMaterial(id);
    if (r.ok) return true;
    const name = r.material?.name ?? 'The selected material';
    Alert.alert(
      r.reason === 'unavailable' ? 'Can’t check stock right now' : 'Material no longer available',
      r.reason === 'unavailable'
        ? 'We couldn’t confirm the material is in stock. Please check your connection and try again.'
        : `${name} is ${r.reason === 'out_of_stock' ? 'out of stock' : 'no longer available'}. Please choose another material for this design.`,
    );
    return false;
  }, [verifyMaterial]);

  const value = useMemo<MaterialState>(
    () => ({ materials, status, refresh: async () => { await load(); }, getMaterial, isMaterialAvailable, verifyMaterial, ensureInStock }),
    [materials, status, load, getMaterial, isMaterialAvailable, verifyMaterial, ensureInStock],
  );
  return <MaterialContext.Provider value={value}>{children}</MaterialContext.Provider>;
}

export function useMaterials() {
  const ctx = useContext(MaterialContext);
  if (!ctx) throw new Error('useMaterials must be used within MaterialProvider');
  return ctx;
}