// LOCATION: src/contexts/ServiceabilityContext.tsx   (REPLACE the existing file)
// CHANGE (criterion 20 · Admin serviceability): service areas are now loaded from the Admin app's `service_areas` table (when EXPO_PUBLIC_SUPABASE_* are set and SERVICE_AREAS_URL is blank),
//         cached on the device, and refreshed every 5 minutes / when the app returns to the foreground. DEFAULT_SERVICE_AREAS stays the offline fallback.
// NEEDS: src/lib/adminConfig.ts (new).
// CHANGE: added the REPRESENTATIVE rule — one place that decides whether a CATTERFLY Representative can be booked:
//         `serviceChecked` (a full 6-digit PIN has been checked), `representativeAvailable` (PIN is in an active service
//         area whose Representative NDA is agreed) and `isRepresentativePin(pin)` for any other PIN (e.g. a visit address).
//         Every screen (Measurement Choice, Book Measurement…) reads these, so the rule cannot be bypassed from another screen.
//
// Single source of truth for "does Catterfly serve this address?".
// The service areas come from the Admin Serviceability module:
//   * set SERVICE_AREAS_URL to the admin endpoint that returns the areas (shape below), or
//   * call `setServiceAreas(areas)` from wherever your app receives the admin config.
// The last config received is cached on the device; DEFAULT_SERVICE_AREAS is only the offline fallback.
//
// Expected admin payload:  { "areas": [ { "id": "madurai", "state": "Tamil Nadu", "city": "Madurai",
//                                          "pincodePrefixes": ["625"], "pincodes": [], "active": true } ] }
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchAdminTable, IS_LIVE_ADMIN } from '../lib/adminConfig'; // NEW: Admin-managed service areas

export interface ServiceArea {
  id: string;
  state: string;
  city: string;
  /** optional Tamil name of the city, shown when the app language is Tamil */
  cityTa?: string;
  /** e.g. ['625'] — every 6-digit PIN starting with this is serviceable */
  pincodePrefixes?: string[];
  /** exact 6-digit PINs */
  pincodes?: string[];
  /** admin can switch an area off without deleting it */
  active: boolean;
  /** true once the Representative NDA is agreed for this area. Representative booking is offered ONLY when this is true. */
  ndaAgreed?: boolean;
}

export type AddressCheckResult = {
  serviceable: boolean;
  reason?: 'invalid_pin' | 'out_of_area' | 'state_mismatch';
  area?: ServiceArea;
};

interface ServiceabilityState {
  pincode: string;
  setPincode: (p: string) => void;
  status: 'idle' | 'checking' | 'serviceable' | 'unserviceable';
  checkPincode: (p: string) => void;
  /** a complete 6-digit delivery PIN has been checked (result is serviceable OR not serviceable) */
  serviceChecked: boolean;
  /** Case A: the checked PIN is serviceable AND the Representative NDA is agreed for its area */
  representativeAvailable: boolean;
  /** same rule for any PIN (used for the visit address when booking a Representative) */
  isRepresentativePin: (pin: string) => boolean;
  serviceAreas: ServiceArea[];
  setServiceAreas: (areas: ServiceArea[]) => void;
  refreshServiceAreas: () => Promise<void>;
  /** Verify a full address against the current service areas (PIN code + state). */
  checkAddress: (a: { pincode: string; state?: string; city?: string }) => Promise<AddressCheckResult>;
}

const ServiceabilityContext = createContext<ServiceabilityState | undefined>(undefined);

/** >>> Put the Admin Serviceability API URL here (leave '' until the admin endpoint is ready) <<< */
const SERVICE_AREAS_URL = '';
const CACHE_KEY = 'catterfly:serviceAreas';

// Offline fallback ONLY (used before the admin config has ever loaded).
// Vellore (PIN 632xxx) is the only live area for now. To add districts later, do NOT edit code:
// add the area in the Admin Serviceability module and the app picks it up through SERVICE_AREAS_URL.
const DEFAULT_SERVICE_AREAS: ServiceArea[] = [
  { id: 'vellore', state: 'Tamil Nadu', city: 'Vellore', cityTa: 'வேலூர்', pincodePrefixes: ['632'], active: true, ndaAgreed: true },
];

/**
 * ONE row of the Admin `service_areas` table -> ServiceArea.  Columns: id, state, city, city_ta, pincode_prefixes (text[]), pincodes (text[]),
 * active (bool), nda_agreed (bool). If your column names differ, change them here — it is the only place.
 */
function mapAreaRow(r: Record<string, any>): ServiceArea | null {
  if (!r || !r.city) return null;
  const list = (v: unknown) => (Array.isArray(v) ? v.map((x) => String(x).trim()).filter(Boolean) : typeof v === 'string' && v.trim() ? v.split(',').map((x) => x.trim()).filter(Boolean) : []);
  return {
    id: String(r.id ?? r.city).toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    state: String(r.state ?? 'Tamil Nadu'),
    city: String(r.city),
    cityTa: r.city_ta ? String(r.city_ta) : undefined,
    pincodePrefixes: list(r.pincode_prefixes),
    pincodes: list(r.pincodes),
    active: r.active !== false && r.is_active !== false,
    ndaAgreed: r.nda_agreed === true,
  };
}

const norm = (s?: string) => (s ?? '').trim().toLowerCase().replace(/\s+/g, ' ');

function findArea(areas: ServiceArea[], pin: string): ServiceArea | undefined {
  return areas.find(
    (a) => a.active && ((a.pincodes ?? []).includes(pin) || (a.pincodePrefixes ?? []).some((p) => pin.startsWith(p))),
  );
}

export function ServiceabilityProvider({ children }: { children: ReactNode }) {
  const [pincode, setPincode] = useState('');
  const [status, setStatus] = useState<ServiceabilityState['status']>('idle');
  const [serviceAreas, setServiceAreasState] = useState<ServiceArea[]>(DEFAULT_SERVICE_AREAS);

  const setServiceAreas = useCallback((areas: ServiceArea[]) => {
    setServiceAreasState(areas);
    AsyncStorage.setItem(CACHE_KEY, JSON.stringify(areas)).catch(() => {});
  }, []);

  const refreshServiceAreas = useCallback(async () => {
    try {
      if (SERVICE_AREAS_URL) {
        const res = await fetch(SERVICE_AREAS_URL);
        const json = await res.json();
        if (Array.isArray(json?.areas)) setServiceAreas(json.areas as ServiceArea[]);
      } else if (IS_LIVE_ADMIN) {
        // Admin Serviceability module -> table `service_areas` (same Supabase project as the catalogue)
        const areas = (await fetchAdminTable('service_areas', 'select=*')).map(mapAreaRow).filter((a): a is ServiceArea => !!a);
        // an empty table is treated as "not configured yet" (Admin switches an area off with active = false, it does not delete every row)
        if (areas.length) setServiceAreas(areas);
      }
    } catch {
      // offline / admin unreachable — keep the cached or default areas
    }
  }, [setServiceAreas]);

  // load the cached admin config, then refresh from the admin module (and again every 5 minutes / on returning to the app)
  useEffect(() => {
    AsyncStorage.getItem(CACHE_KEY)
      .then((raw) => {
        if (!raw) return;
        const cached = JSON.parse(raw);
        if (Array.isArray(cached) && cached.length) setServiceAreasState(cached);
      })
      .catch(() => {})
      .finally(() => void refreshServiceAreas());
    const tick = setInterval(() => void refreshServiceAreas(), 5 * 60 * 1000);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') void refreshServiceAreas();
    });
    return () => {
      clearInterval(tick);
      sub.remove();
    };
  }, [refreshServiceAreas]);

  const checkAddress: ServiceabilityState['checkAddress'] = async ({ pincode: pin, state }) => {
    await new Promise((res) => setTimeout(res, 600)); // replace with the admin API call if you check server-side
    if (!/^\d{6}$/.test(pin)) return { serviceable: false, reason: 'invalid_pin' };
    const area = findArea(serviceAreas, pin);
    if (!area) return { serviceable: false, reason: 'out_of_area' };
    if (state && norm(state) !== norm(area.state)) return { serviceable: false, reason: 'state_mismatch', area };
    return { serviceable: true, area };
  };

  const checkPincode = (p: string) => {
    setPincode(p);
    setStatus('checking');
    setTimeout(() => {
      setStatus(p.length === 6 && findArea(serviceAreas, p) ? 'serviceable' : 'unserviceable');
    }, 700);
  };

  const isRepresentativePin = (pin: string) => {
    const area = /^\d{6}$/.test(pin) ? findArea(serviceAreas, pin) : undefined;
    return !!area && area.ndaAgreed === true;
  };
  const serviceChecked = pincode.length === 6 && (status === 'serviceable' || status === 'unserviceable');
  const representativeAvailable = serviceChecked && status === 'serviceable' && isRepresentativePin(pincode);

  return (
    <ServiceabilityContext.Provider
      value={{ pincode, setPincode, status, checkPincode, serviceChecked, representativeAvailable, isRepresentativePin, serviceAreas, setServiceAreas, refreshServiceAreas, checkAddress }}
    >
      {children}
    </ServiceabilityContext.Provider>
  );
}

export function useServiceability() {
  const ctx = useContext(ServiceabilityContext);
  if (!ctx) throw new Error('useServiceability must be used within ServiceabilityProvider');
  return ctx;
}