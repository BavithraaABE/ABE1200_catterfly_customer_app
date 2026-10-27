import { createContext, useContext, useState, type ReactNode } from 'react';

interface DeliveryState {
  otpVerified: boolean;
  rating: number;
  feedback: string;
  verifyOtp: (otp: string) => boolean;
  setRating: (r: number) => void;
  setFeedback: (f: string) => void;
  submitFeedback: () => void;
  submitted: boolean;
}

const DeliveryContext = createContext<DeliveryState | undefined>(undefined);

export function DeliveryProvider({ children }: { children: ReactNode }) {
  const [otpVerified, setOtpVerified] = useState(false);
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const verifyOtp = (otp: string) => {
    const ok = otp.length === 4;
    setOtpVerified(ok);
    return ok;
  };

  const submitFeedback = () => setSubmitted(true);

  return (
    <DeliveryContext.Provider
      value={{ otpVerified, rating, feedback, verifyOtp, setRating, setFeedback, submitFeedback, submitted }}
    >
      {children}
    </DeliveryContext.Provider>
  );
}

export function useDelivery() {
  const ctx = useContext(DeliveryContext);
  if (!ctx) throw new Error('useDelivery must be used within DeliveryProvider');
  return ctx;
}
