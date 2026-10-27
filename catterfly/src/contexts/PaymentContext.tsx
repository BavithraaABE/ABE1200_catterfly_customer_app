import { createContext, useContext, useState, type ReactNode } from 'react';

export type PaymentMethod = 'UPI' | 'Credit / Debit Card' | 'Net Banking' | 'Wallets';

interface PaymentState {
  method: PaymentMethod;
  setMethod: (m: PaymentMethod) => void;
  processing: boolean;
  payNow: (amount: number, onSuccess: () => void) => void;
}

const PaymentContext = createContext<PaymentState | undefined>(undefined);

export function PaymentProvider({ children }: { children: ReactNode }) {
  const [method, setMethod] = useState<PaymentMethod>('UPI');
  const [processing, setProcessing] = useState(false);

  const payNow: PaymentState['payNow'] = (_amount, onSuccess) => {
    setProcessing(true);
    setTimeout(() => {
      setProcessing(false);
      onSuccess();
    }, 1400);
  };

  return <PaymentContext.Provider value={{ method, setMethod, processing, payNow }}>{children}</PaymentContext.Provider>;
}

export function usePayment() {
  const ctx = useContext(PaymentContext);
  if (!ctx) throw new Error('usePayment must be used within PaymentProvider');
  return ctx;
}
