// LOCATION: src/contexts/AdminConfigContext.tsx   (NEW file)
// Keeps the Admin-managed PRICING (lib/adminConfig.ts) fresh: paints from the last good copy on the device, then fetches the live row,
// and re-fetches every 5 minutes and whenever the app returns to the foreground. Renders nothing of its own.
// (Offers and Service Areas are refreshed by their own contexts — OffersContext / ServiceabilityContext.)
import { useCallback, useEffect, type ReactNode } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { applyPricing, fetchAdminTable, IS_LIVE_ADMIN, PRICING_TABLE } from '../lib/adminConfig';

const CACHE_KEY = 'catterfly:pricing';
const REFRESH_EVERY_MS = 5 * 60 * 1000;

export function AdminConfigProvider({ children }: { children: ReactNode }) {
  const load = useCallback(async () => {
    if (!IS_LIVE_ADMIN) return; // DEV: the built-in defaults stay in force
    try {
      const rows = await fetchAdminTable(PRICING_TABLE, 'select=config&id=eq.1');
      const config = rows[0]?.config;
      if (config && typeof config === 'object') {
        applyPricing(config);
        AsyncStorage.setItem(CACHE_KEY, JSON.stringify(config)).catch(() => {});
      }
    } catch (e) {
      console.warn('[admin-config] pricing refresh failed — keeping the last good copy', e);
    }
  }, []);

  useEffect(() => {
    AsyncStorage.getItem(CACHE_KEY)
      .then((raw) => {
        if (raw) applyPricing(JSON.parse(raw));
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
  }, [load]);

  return <>{children}</>;
}