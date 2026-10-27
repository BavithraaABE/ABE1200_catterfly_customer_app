import { createContext, useContext, useState, type ReactNode } from 'react';

interface SubscriptionState {
  isMember: boolean;
  renewalDate: string | null;
  subscribe: () => void;
  cancel: () => void;
}

const SubscriptionContext = createContext<SubscriptionState | undefined>(undefined);

export function SubscriptionProvider({ children }: { children: ReactNode }) {
  const [isMember, setIsMember] = useState(false);
  const [renewalDate, setRenewalDate] = useState<string | null>(null);

  const subscribe = () => {
    setIsMember(true);
    const d = new Date();
    d.setFullYear(d.getFullYear() + 1);
    setRenewalDate(d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }));
  };

  const cancel = () => {
    setIsMember(false);
    setRenewalDate(null);
  };

  return (
    <SubscriptionContext.Provider value={{ isMember, renewalDate, subscribe, cancel }}>
      {children}
    </SubscriptionContext.Provider>
  );
}

export function useSubscription() {
  const ctx = useContext(SubscriptionContext);
  if (!ctx) throw new Error('useSubscription must be used within SubscriptionProvider');
  return ctx;
}
