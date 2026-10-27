// LOCATION: src/contexts/ServiceabilityContext.tsx   (REPLACE the existing file)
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
import AsyncStorage from '@react-native-async-storage/async-storage';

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
  { id: 'vellore', state: 'Tamil Nadu', city: 'Vellore', cityTa: 'வேலூர்', pincodePrefixes: ['632'], active: true },
];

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
    if (!SERVICE_AREAS_URL) return;
    try {
      const res = await fetch(SERVICE_AREAS_URL);
      const json = await res.json();
      if (Array.isArray(json?.areas)) setServiceAreas(json.areas as ServiceArea[]);
    } catch {
      // offline / admin unreachable — keep the cached or default areas
    }
  }, [setServiceAreas]);

  // load the cached admin config, then refresh from the admin module
  useEffect(() => {
    AsyncStorage.getItem(CACHE_KEY)
      .then((raw) => {
        if (!raw) return;
        const cached = JSON.parse(raw);
        if (Array.isArray(cached) && cached.length) setServiceAreasState(cached);
      })
      .catch(() => {})
      .finally(() => void refreshServiceAreas());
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

  return (
    <ServiceabilityContext.Provider
      value={{ pincode, setPincode, status, checkPincode, serviceAreas, setServiceAreas, refreshServiceAreas, checkAddress }}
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