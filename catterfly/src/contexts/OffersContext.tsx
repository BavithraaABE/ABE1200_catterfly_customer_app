import { createContext, useContext, useState, type ReactNode } from 'react';
import type { Offer } from '../types';

interface OffersState {
  offers: Offer[];
  appliedCode: string | null;
  applyCode: (code: string) => { success: boolean; message: string };
  clearCode: () => void;
}

const OffersContext = createContext<OffersState | undefined>(undefined);

const OFFERS: Offer[] = [
  { id: 'o1', title: 'Flat 10% OFF', description: 'On orders above ₹1,499', code: 'CAT10' },
  { id: 'o2', title: '₹200 OFF', description: 'On orders above ₹2,499', code: 'SAVE200' },
  { id: 'o3', title: 'Free Delivery', description: 'On all prepaid orders', code: 'FREESHIP', applied: true },
];

export function OffersProvider({ children }: { children: ReactNode }) {
  const [appliedCode, setAppliedCode] = useState<string | null>(null);

  const applyCode = (code: string) => {
    const offer = OFFERS.find((o) => o.code.toLowerCase() === code.trim().toLowerCase());
    if (!offer) return { success: false, message: 'This code is not valid. Please check and try again.' };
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
