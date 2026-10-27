import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import type { Address, User } from '../types';
import { useAuth } from './AuthContext';

interface UserState {
  user: User;
  addresses: Address[];
  updateUser: (u: Partial<User>) => void;
  addAddress: (a: Address) => void;
  removeAddress: (id: string) => void;
  setDefaultAddress: (id: string) => void;
}

const UserContext = createContext<UserState | undefined>(undefined);

export function UserProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, name: authName, phone: authPhone } = useAuth();

  const [user, setUser] = useState<User>({
    name: '',
    phone: '',
    email: '',
    membership: 'Free',
    referralCode: 'XYRO980',
  });

  const [addresses, setAddresses] = useState<Address[]>([
    { id: 'a1', label: 'Home', line1: '12, Anna Nagar 3rd Street', city: 'Madurai', pincode: '625020', isDefault: true },
    { id: 'a2', label: 'Work', line1: 'Textile Park, SIDCO Estate', city: 'Madurai', pincode: '625014' },
  ]);

  // Whenever AuthContext commits a real, verified name/phone, mirror it here.
  useEffect(() => {
    if (isAuthenticated && authName) {
      setUser((prev) => ({
        ...prev,
        name: authName,
        phone: authPhone ?? prev.phone,
      }));
    }
  }, [isAuthenticated, authName, authPhone]);

  const updateUser = (u: Partial<User>) => setUser((prev) => ({ ...prev, ...u }));
  const addAddress = (a: Address) => setAddresses((prev) => [...prev, a]);
  const removeAddress = (id: string) => setAddresses((prev) => prev.filter((a) => a.id !== id));
  const setDefaultAddress = (id: string) =>
    setAddresses((prev) => prev.map((a) => ({ ...a, isDefault: a.id === id })));

  return (
    <UserContext.Provider value={{ user, addresses, updateUser, addAddress, removeAddress, setDefaultAddress }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const ctx = useContext(UserContext);
  if (!ctx) throw new Error('useUser must be used within UserProvider');
  return ctx;
}