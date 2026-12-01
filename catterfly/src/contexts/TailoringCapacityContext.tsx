// LOCATION: src/contexts/TailoringCapacityContext.tsx   (NEW file)
// Live tailoring capacity + delivery timeline, managed by Admin (see lib/tailoringCapacity.ts). Independent of MaterialContext:
// a material can be buyable while tailoring is full. Same freshness rule as materials — a stale answer is never trusted:
//  * re-fetched every minute, when the app returns to the foreground, and on demand (verifyTailoring — use right before stitching starts)
//  * if the live data can't be loaded and the last good copy is older than TAILORING_MAX_STALE_MS -> state 'unknown' (stitching is held back,
//    material-only purchase is NOT affected)
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  fetchTailoringRows, IS_LIVE_TAILORING, resolveTailoring, TAILORING_MAX_STALE_MS, TAILORING_REFRESH_EVERY_MS,
  type TailoringInfo, type TailoringRow,
} from '../lib/tailoringCapacity';

const CACHE_KEY = 'catterfly:tailoring';
export type TailoringStatus = 'loading' | 'ready' | 'unavailable';

interface TailoringState {
  status: TailoringStatus;
  /** Current tailoring state for a garment category ('chudi' | 'kurti' | 'blouse'). */
  tailoringFor: (category: string) => TailoringInfo;
  refresh: () => Promise<void>;
  /** Forces a fresh fetch and returns the up-to-date state (state 'unknown' if it could not be loaded). */
  verifyTailoring: (category: string) => Promise<TailoringInfo>;
}

const Ctx = createContext<TailoringState | undefined>(undefined);

export function TailoringCapacityProvider({ children }: { children: ReactNode }) {
  const [rows, setRows] = useState<TailoringRow[]>([]);
  const [fetchedAt, setFetchedAt] = useState<number | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [now, setNow] = useState(Date.now());
  const inFlight = useRef<Promise<TailoringRow[] | null> | null>(null);

  const load = useCallback((): Promise<TailoringRow[] | null> => {
    if (inFlight.current) return inFlight.current;
    const p = fetchTailoringRows()
      .then((r) => {
        setRows(r);
        setFetchedAt(Date.now());
        AsyncStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), rows: r })).catch(() => {});
        return r;
      })
      .catch((e) => { console.warn('[tailoring] refresh failed', e); return null; })
      .finally(() => { setLoaded(true); inFlight.current = null; });
    inFlight.current = p;
    return p;
  }, []);

  useEffect(() => {
    if (!IS_LIVE_TAILORING) console.warn('[tailoring] EXPO_PUBLIC_SUPABASE_URL / _ANON_KEY not set — using the DEV capacity (open, 10–14 days).');
    AsyncStorage.getItem(CACHE_KEY)
      .then((raw) => {
        if (!raw) return;
        const c = JSON.parse(raw) as { at: number; rows: TailoringRow[] };
        if (Date.now() - c.at <= TAILORING_MAX_STALE_MS) {
          setRows((prev) => (prev.length ? prev : c.rows));
          setFetchedAt((prev) => prev ?? c.at);
        }
      })
      .catch(() => {})
      .finally(() => void load());
  }, [load]);

  useEffect(() => {
    const tick = setInterval(() => { setNow(Date.now()); void load(); }, TAILORING_REFRESH_EVERY_MS);
    const clock = setInterval(() => setNow(Date.now()), 15000);
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') { setNow(Date.now()); void load(); } });
    return () => { clearInterval(tick); clearInterval(clock); sub.remove(); };
  }, [load]);

  const fresh = fetchedAt !== null && now - fetchedAt <= TAILORING_MAX_STALE_MS;
  const status: TailoringStatus = fresh ? 'ready' : loaded ? 'unavailable' : 'loading';

  const tailoringFor = useCallback(
    (category: string): TailoringInfo => (fresh ? resolveTailoring(rows, category) : { category: category.toLowerCase(), state: 'unknown', canStitch: false }),
    [fresh, rows],
  );

  const verifyTailoring = useCallback(async (category: string): Promise<TailoringInfo> => {
    const latest = await load();
    return latest ? resolveTailoring(latest, category) : { category: category.toLowerCase(), state: 'unknown', canStitch: false };
  }, [load]);

  const value = useMemo<TailoringState>(() => ({ status, tailoringFor, refresh: async () => { await load(); }, verifyTailoring }), [status, tailoringFor, load, verifyTailoring]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTailoring() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useTailoring must be used within TailoringCapacityProvider');
  return ctx;
}