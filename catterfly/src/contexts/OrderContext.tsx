// LOCATION: src/contexts/OrderContext.tsx   (REPLACE the existing file)
import { createContext, useContext, useState, type ReactNode } from 'react';
import type { DeliveryFeedback, Order, OrderStage, RepFeedback } from '../types';
import { useNotifications } from './NotificationContext'; // NEW

interface OrderState {
  orders: Order[];
  /** Orders waiting for the customer's payment (newest first). */
  pendingPayments: Order[];
  placeOrder: (o: Omit<Order, 'id' | 'stage' | 'placedOn'>) => Order;
  /** Call this when an order created by the representative app reaches the customer app
   *  (from your backend / push notification / polling). */
  receiveRepOrder: (o: Omit<Order, 'stage' | 'placedOn' | 'paymentStatus' | 'source'> & { placedOn?: string }) => Order;
  markPaid: (id: string, method: string, paidAmount?: number) => void;
  /** NEW: customer's feedback about the representative who placed this order (one per order). */
  submitRepFeedback: (id: string, fb: Omit<RepFeedback, 'submittedAt'>) => void;
  /** Delivery-agent and tailor ratings from the Delivery Confirmation screen (one per order). */
  submitDeliveryFeedback: (id: string, fb: Omit<DeliveryFeedback, 'submittedAt'>) => void;
  advanceStage: (id: string) => void;
}

const OrderContext = createContext<OrderState | undefined>(undefined);

const STAGES: OrderStage[] = ['Confirmed', 'Measurement', 'Cutting', 'Stitching', 'Quality Check', 'Ready for Delivery', 'Out for Delivery', 'Delivered'];

const today = () => new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

export function OrderProvider({ children }: { children: ReactNode }) {
  const { addNotification } = useNotifications(); // NEW
  const [orders, setOrders] = useState<Order[]>([
    {
      id: 'CT12548',
      designName: 'Designer Blouse — Purple Silk',
      category: 'Blouse',
      amount: 1299,
      stage: 'Stitching',
      placedOn: '14 May 2025',
      expectedDelivery: '20 May 2025',
      paymentStatus: 'paid',
    },
    // DEMO ONLY — simulates an order the representative placed after the doorstep measurement.
    // Delete this object once your backend feeds real orders through `receiveRepOrder`.
    {
      id: 'CT20931',
      designName: 'Designer Blouse — Boat Neck',
      category: 'Blouse',
      amount: 1899,
      stage: 'Measurement',
      placedOn: today(),
      expectedDelivery: '',
      paymentStatus: 'pending',
      source: 'representative',
      repName: 'Ravi K.',
      details: [
        { label: 'Pattern', value: 'Boat Neck, Sleeve 2' },
        { label: 'Fabric', value: 'Satin Silk' },
        { label: 'Measurements', value: 'Taken at your doorstep' },
      ],
    },
  ]);

  const pendingPayments = orders.filter((o) => o.paymentStatus === 'pending');

  const placeOrder: OrderState['placeOrder'] = (o) => {
    const newOrder: Order = {
      ...o,
      id: `CT${Math.floor(10000 + Math.random() * 89999)}`,
      stage: 'Confirmed',
      stageDates: { Confirmed: today() },
      placedOn: today(),
      // Checkout pays BEFORE placing the order, so default is "paid".
      paymentStatus: o.paymentStatus ?? 'paid',
    };
    setOrders((prev) => [newOrder, ...prev]);
    return newOrder;
  };

  const receiveRepOrder: OrderState['receiveRepOrder'] = (o) => {
    const existing = orders.find((x) => x.id === o.id);
    if (existing) return existing;
    const newOrder: Order = {
      ...o,
      stage: 'Measurement',
      placedOn: o.placedOn ?? today(),
      paymentStatus: 'pending',
      source: 'representative',
    };
    setOrders((prev) => [newOrder, ...prev]);
    // NEW: "payment pending" notification, tapping it opens the pay screen
    addNotification({
      title: 'Payment pending',
      body: `Your order #${newOrder.id} (${newOrder.designName}) is ready. Pay ₹${newOrder.amount.toLocaleString('en-IN')} to start stitching.`,
      type: 'order',
      link: `/pay/${newOrder.id}`,
      titleKey: 'notifPaymentPendingTitle',
      bodyKey: 'notifPaymentPendingBody',
      params: { id: newOrder.id, design: newOrder.designName, amount: newOrder.amount.toLocaleString('en-IN') },
    });
    // NEW: ask the customer to rate the representative (the visit is over once the rep places the order)
    if (newOrder.repName) {
      addNotification({
        title: 'Rate your representative',
        body: `How was your doorstep visit with ${newOrder.repName}? Please give us your feedback.`,
        type: 'system',
        link: `/rep-feedback/${newOrder.id}`,
      });
    }
    return newOrder;
  };

  // NEW: replace the setOrders call with your API call if you save feedback on a server.
  const submitRepFeedback: OrderState['submitRepFeedback'] = (id, fb) =>
    setOrders((prev) =>
      prev.map((x) => (x.id === id && !x.repFeedback ? { ...x, repFeedback: { ...fb, submittedAt: Date.now() } } : x))
    );

  // The tailor ratings (deliveryFeedback.tailor) are what the Tailor app should show.
  // Replace the setOrders call with your API call (e.g. POST /orders/:id/feedback) so the Tailor app receives them.
  const submitDeliveryFeedback: OrderState['submitDeliveryFeedback'] = (id, fb) =>
    setOrders((prev) =>
      prev.map((x) => (x.id === id && !x.deliveryFeedback ? { ...x, deliveryFeedback: { ...fb, submittedAt: Date.now() } } : x))
    );

  const markPaid: OrderState['markPaid'] = (id, method, paidAmount) => {
    const order = orders.find((x) => x.id === id);
    setOrders((prev) =>
      prev.map((x) =>
        x.id === id
          ? { ...x, paymentStatus: 'paid', paymentMethod: method, paidOn: today(), amount: paidAmount ?? x.amount }
          : x
      )
    );
    // NEW: "payment received" notification
    if (order) {
      addNotification({
        title: 'Payment received',
        body: `₹${(paidAmount ?? order.amount).toLocaleString('en-IN')} paid for order #${order.id}. We will start work on your outfit.`,
        type: 'order',
        link: `/order-tracking/${order.id}`,
        titleKey: 'notifPaymentReceivedTitle',
        bodyKey: 'notifPaymentReceivedBody',
        params: { id: order.id, amount: (paidAmount ?? order.amount).toLocaleString('en-IN') },
      });
    }
  };

  const advanceStage = (id: string) =>
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== id) return o;
        const idx = STAGES.indexOf(o.stage);
        const next = STAGES[Math.min(idx + 1, STAGES.length - 1)];
        return { ...o, stage: next, stageDates: { ...o.stageDates, [next]: today() } };
      })
    );

  return (
    <OrderContext.Provider value={{ orders, pendingPayments, placeOrder, receiveRepOrder, markPaid, submitRepFeedback, submitDeliveryFeedback, advanceStage }}>
      {children}
    </OrderContext.Provider>
  );
}

export function useOrders() {
  const ctx = useContext(OrderContext);
  if (!ctx) throw new Error('useOrders must be used within OrderProvider');
  return ctx;
}

export { STAGES };