// LOCATION: src/contexts/NotificationContext.tsx   (REPLACE the existing file)
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DeviceEventEmitter } from 'react-native';
import type { Notification } from '../types';

interface NotificationState {
  notifications: Notification[];
  unreadCount: number;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  addNotification: (n: Omit<Notification, 'id' | 'read' | 'time' | 'timeKey' | 'timeParams'>) => void;
}

const NotificationContext = createContext<NotificationState | undefined>(undefined);
const PREF_KEY = 'catterfly.notification-preferences.v1';
type Prefs = { orders: boolean; payments: boolean; offers: boolean; rewards: boolean; delivery: boolean };
const DEFAULT_PREFS: Prefs = { orders: true, payments: true, offers: false, rewards: false, delivery: true };

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  useEffect(() => {
    AsyncStorage.getItem(PREF_KEY).then((raw) => { if (raw) setPrefs({ ...DEFAULT_PREFS, ...JSON.parse(raw) }); }).catch(() => {});
    const sub = DeviceEventEmitter.addListener('catterfly.notification-preferences.changed', (next: Prefs) => setPrefs({ ...DEFAULT_PREFS, ...next }));
    return () => sub.remove();
  }, []);
  const [notifications, setNotifications] = useState<Notification[]>([
    // DEMO ONLY: matches the demo order CT20931 in OrderContext. Delete with it.
    { id: 'n0', title: 'Payment pending', body: 'Your order #CT20931 (Designer Blouse — Boat Neck) is ready. Pay ₹1,899 to start stitching.', time: 'Just now', read: false, type: 'order', link: '/pay/CT20931',
      titleKey: 'notifPaymentPendingTitle', bodyKey: 'notifPaymentPendingBody', params: { id: 'CT20931', design: 'Designer Blouse — Boat Neck', amount: '1,899' }, timeKey: 'notifJustNow' },
    // DEMO ONLY: feedback request for the demo order CT20931 (receiveRepOrder adds this automatically for real orders). Delete with it.
    { id: 'n0b', title: 'Rate your representative', body: 'How was your doorstep visit with Ravi K.? Please give us your feedback.', time: 'Just now', read: false, type: 'system', link: '/rep-feedback/CT20931',
      timeKey: 'notifJustNow' },
    { id: 'n1', title: 'Order shipped', body: 'Your Designer Blouse is out for delivery.', time: '2h ago', read: false, type: 'order',
      titleKey: 'notifShippedTitle', bodyKey: 'notifShippedBody', timeKey: 'notifHoursAgo', timeParams: { n: 2 } },
    { id: 'n2', title: 'Flat 10% OFF', body: 'Use code CAT10 on your next order.', time: '1d ago', read: false, type: 'offer',
      titleKey: 'notifOfferTitle', bodyKey: 'notifOfferBody', timeKey: 'notifDaysAgo', timeParams: { n: 1 } },
    { id: 'n3', title: 'Measurement confirmed', body: 'Your doorstep appointment is booked for 13 May.', time: '2d ago', read: true, type: 'system',
      titleKey: 'notifMeasureConfirmedTitle', bodyKey: 'notifMeasureConfirmedBody', params: { date: '13 May' }, timeKey: 'notifDaysAgo', timeParams: { n: 2 } },
  ]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAsRead = (id: string) =>
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));

  const markAllAsRead = () => setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));

  const addNotification: NotificationState['addNotification'] = (n) => {
    const words = `${n.title} ${n.body}`.toLowerCase();
    let allowed = true;
    if (n.type === 'offer') allowed = prefs.offers;
    else if (/reward|referral|points|gift card/.test(words)) allowed = prefs.rewards;
    else if (/payment|refund|paid|transaction/.test(words)) allowed = prefs.payments;
    else if (/deliver|shipped|dispatch|out for delivery/.test(words)) allowed = prefs.delivery;
    else if (n.type === 'order') allowed = prefs.orders;
    if (!allowed) return;
    setNotifications((prev) => [{ ...n, id: `n${prev.length + 1}`, read: false, time: 'Just now', timeKey: 'notifJustNow' }, ...prev]);
  };

  return (
    <NotificationContext.Provider value={{ notifications, unreadCount, markAsRead, markAllAsRead, addNotification }}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be used within NotificationProvider');
  return ctx;
}