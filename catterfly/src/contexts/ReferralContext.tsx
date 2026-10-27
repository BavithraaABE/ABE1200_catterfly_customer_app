import { createContext, useContext, useState, type ReactNode } from 'react';

export interface ReferralEntry {
  name: string;
  status: 'Invited' | 'Joined' | 'Reward Earned';
  reward: number;
}

interface ReferralState {
  code: string;
  totalEarned: number;
  history: ReferralEntry[];
  sendInvite: (name: string) => void;
}

const ReferralContext = createContext<ReferralState | undefined>(undefined);

export function ReferralProvider({ children }: { children: ReactNode }) {
  const [history, setHistory] = useState<ReferralEntry[]>([
    { name: 'Anjali R.', status: 'Reward Earned', reward: 200 },
    { name: 'Meena S.', status: 'Joined', reward: 0 },
  ]);

  const totalEarned = history.reduce((sum, h) => sum + h.reward, 0);

  const sendInvite = (name: string) =>
    setHistory((prev) => [{ name, status: 'Invited', reward: 0 }, ...prev]);

  return (
    <ReferralContext.Provider value={{ code: 'PRIYA200', totalEarned, history, sendInvite }}>
      {children}
    </ReferralContext.Provider>
  );
}

export function useReferral() {
  const ctx = useContext(ReferralContext);
  if (!ctx) throw new Error('useReferral must be used within ReferralProvider');
  return ctx;
}
