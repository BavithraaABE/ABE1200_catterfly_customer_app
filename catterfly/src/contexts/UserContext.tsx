// LOCATION: src/contexts/UserContext.tsx   (REPLACE the existing file)
// CHANGE: the Customer ID is now STABLE (derived from the verified mobile number, so it no longer changes on every app start)
//         and the referral code is built from it (lib/referral.ts). Replace makeCustomerId() once the backend issues real IDs.
import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import type { Address, User } from '../types';
import { useAuth } from './AuthContext';
import { makeReferralCode } from '../lib/referral';

interface UserState {
  user: User;
  addresses: Address[];
  updateUser: (u: Partial<User>) => void;
  addAddress: (a: Address) => void;
  updateAddress: (a: Address) => void;
  removeAddress: (id: string) => void;
  setDefaultAddress: (id: string) => void;
}

/**
 * Customer ID shown on the profile (read-only), e.g. CF-483920.
 * Derived from the customer's login identity so the same customer always gets the same ID (the referral code is built from it).
 * With 6 digits two customers can, rarely, collide — replace this with the ID issued by the backend once it is available.
 */
function makeCustomerId(identity: string) {
  let h = 0x811c9dc5; // FNV-1a
  for (let i = 0; i < identity.length; i++) {
    h ^= identity.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `CF-${100000 + (h % 900000)}`;
}

const UserContext = createContext<UserState | undefined>(undefined);

export function UserProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, name: authName, phone: authPhone } = useAuth();

  const [user, setUser] = useState<User>({
    name: '',
    phone: '',
    email: '',
    membership: 'Free',
    referralCode: '',
    customerId: '', // set below as soon as the customer is logged in
    specialDates: [],
  });

  const [addresses, setAddresses] = useState<Address[]>([
    { id: 'a1', label: 'Home', line1: '12, Anna Nagar 3rd Street', city: 'Madurai', pincode: '625020', isDefault: true },
    { id: 'a2', label: 'Work', line1: 'Textile Park, SIDCO Estate', city: 'Madurai', pincode: '625014' },
  ]);

  // Whenever AuthContext commits a real, verified name/phone, mirror it here.
  useEffect(() => {
    if (isAuthenticated && authName) {
      // Google logins have no number, so the name stands in for it
      const identity = authPhone && authPhone !== 'Google Account' ? authPhone : `google:${authName}`;
      const customerId = makeCustomerId(identity);
      setUser((prev) => ({
        ...prev,
        name: authName,
        phone: authPhone ?? prev.phone,
        customerId,
        referralCode: makeReferralCode(customerId),
      }));
    }
  }, [isAuthenticated, authName, authPhone]);

  const updateUser = (u: Partial<User>) => setUser((prev) => ({ ...prev, ...u }));
  const addAddress = (a: Address) => setAddresses((prev) => [...prev, a]);
  const updateAddress = (a: Address) => setAddresses((prev) => prev.map((item) => item.id === a.id ? a : item));
  const removeAddress = (id: string) => setAddresses((prev) => prev.filter((a) => a.id !== id));
  const setDefaultAddress = (id: string) =>
    setAddresses((prev) => prev.map((a) => ({ ...a, isDefault: a.id === id })));

  return (
    <UserContext.Provider value={{ user, addresses, updateUser, addAddress, updateAddress, removeAddress, setDefaultAddress }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const ctx = useContext(UserContext);
  if (!ctx) throw new Error('useUser must be used within UserProvider');
  return ctx;
}