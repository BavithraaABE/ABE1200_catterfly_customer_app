// LOCATION: src/contexts/OrderContext.tsx   (REPLACE the existing file)
// CHANGE (Order confirmation): placeOrder() now (1) gives the order a UNIQUE Order ID (the server's ID wins when payment verification returned one),
//         (2) keeps its OWN deep, FROZEN copy of the measurement snapshot, design choices, details, address and checkout summary — later edits to the saved
//         measurement profile or design preferences cannot touch a confirmed order, (3) links every material / measurement / design ID to the Order ID
//         (order.confirmation), (4) sends the "Order confirmed" + "Payment received" notifications, (5) hands the complete record to the backend for authorised Admin users
//         (retried from a local outbox when offline). NEEDS: src/lib/orderConfirmation.ts (new), Order.confirmation in src/types/index.ts.
// CHANGE: every new order is stamped automatically with the customer's CATTERFLY plan benefits (Signature: priority tailoring, priority
//         representative, reward-point multiplier) and the design previews used while customising it are attached to the order.
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { DeliveryFeedback, Order, OrderReview, OrderStage, RepFeedback } from '../types';
import { useNotifications } from './NotificationContext'; // NEW
import { buildAdminOrderRecord, buildOrderConfirmation, deepClone, deepFreeze, flushOrderOutbox, generateOrderId, submitOrderToAdmin } from '../lib/orderConfirmation'; // NEW
import { usePlanMembership } from './MembershipPlanContext'; // NEW: Essentials / Signature benefits (provider sits above OrderProvider)

interface OrderState {
  orders: Order[];
  /** Orders waiting for the customer's payment (newest first). */
  pendingPayments: Order[];
  /** Creates the confirmed order. Call ONLY after the payment has been verified. `orderId` = ID assigned by the server (optional); `verification` = what verifyPayment() returned. */
  placeOrder: (o: Omit<Order, 'id' | 'stage' | 'placedOn' | 'confirmation'> & { orderId?: string; verification?: { reference?: string; mode: 'gateway' | 'demo' } }) => Order;
  /** Call this when an order created by the representative app reaches the customer app
   *  (from your backend / push notification / polling). */
  receiveRepOrder: (o: Omit<Order, 'stage' | 'placedOn' | 'paymentStatus' | 'source'> & { placedOn?: string }) => Order;
  markPaid: (id: string, method: string, paidAmount?: number) => void;
  /** NEW: customer's feedback about the representative who placed this order (one per order). */
  submitRepFeedback: (id: string, fb: Omit<RepFeedback, 'submittedAt'>) => void;
  /** Delivery-agent and tailor ratings from the Delivery Confirmation screen (one per order). */
  submitDeliveryFeedback: (id: string, fb: Omit<DeliveryFeedback, 'submittedAt'>) => void;
  advanceStage: (id: string) => void;
  /** Rating (1-5) + optional written review for a delivered order. Submitting again edits the earlier review. */
  submitReview: (id: string, review: Omit<OrderReview, 'submittedAt'>) => void;
}

const OrderContext = createContext<OrderState | undefined>(undefined);

/** Journey of a material-only order: no measurement / cutting / stitching / quality-check steps. */
export const MATERIAL_ONLY_STAGES: OrderStage[] = ['Confirmed', 'Ready for Delivery', 'Out for Delivery', 'Delivered'];
const STAGES: OrderStage[] = ['Confirmed', 'Measurement', 'Cutting', 'Stitching', 'Quality Check', 'Ready for Delivery', 'Out for Delivery', 'Delivered'];

const today = () => new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

export function OrderProvider({ children }: { children: ReactNode }) {
  const { addNotification } = useNotifications(); // NEW
  const plan = usePlanMembership(); // NEW
  const [orders, setOrders] = useState<Order[]>([
    // DEMO ONLY — past, delivered orders so "Previous Orders", "Order History" and "Ratings & Reviews" have something to show.
    // Delete these two once your backend supplies real order history.
    {
      id: 'CT09877',
      designName: 'Designer Blouse — Purple Silk',
      category: 'Blouse',
      amount: 1499,
      stage: 'Delivered',
      placedOn: '02 Mar 2026',
      expectedDelivery: '10 Mar 2026',
      paymentStatus: 'paid',
      stageDates: { Confirmed: '02 Mar 2026', Measurement: '03 Mar 2026', Cutting: '04 Mar 2026', Stitching: '06 Mar 2026', 'Quality Check': '08 Mar 2026', 'Ready for Delivery': '09 Mar 2026', 'Out for Delivery': '10 Mar 2026', Delivered: '10 Mar 2026' },
      review: { rating: 5, comment: 'Perfect fit and beautiful finishing.', submittedAt: Date.now() - 1000 * 60 * 60 * 24 * 240 },
    },
    {
      id: 'CT08120',
      designName: 'Kurti — Cotton Straight Cut',
      category: 'Kurti',
      amount: 1199,
      stage: 'Delivered',
      placedOn: '18 Nov 2025',
      expectedDelivery: '26 Nov 2025',
      paymentStatus: 'paid',
      isCustom: true,
      stageDates: { Confirmed: '18 Nov 2025', Measurement: '19 Nov 2025', Cutting: '20 Nov 2025', Stitching: '22 Nov 2025', 'Quality Check': '24 Nov 2025', 'Ready for Delivery': '25 Nov 2025', 'Out for Delivery': '26 Nov 2025', Delivered: '26 Nov 2025' },
    },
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

  // always-current list, so two orders created in the same moment can never get the same ID
  const ordersRef = useRef<Order[]>(orders);
  ordersRef.current = orders;

  // orders that could not reach the backend earlier (offline) are retried when the app opens
  useEffect(() => {
    flushOrderOutbox().catch(() => {});
  }, []);

  const placeOrder: OrderState['placeOrder'] = (input) => {
    const { orderId: preferredId, verification, ...o } = input;
    const id = generateOrderId(ordersRef.current.map((x) => x.id), preferredId);
    const paid = (o.paymentStatus ?? 'paid') === 'paid';

    // The order keeps its OWN copy of everything the customer confirmed. Nothing here points at live profile / studio state.
    const base: Order = {
      ...o,
      id,
      stage: 'Confirmed',
      stageDates: { Confirmed: today() },
      placedOn: today(),
      // Checkout pays BEFORE placing the order, so default is "paid".
      paymentStatus: o.paymentStatus ?? 'paid',
      measurementSnapshot: deepClone(o.measurementSnapshot),
      designStudio: deepClone(o.designStudio),
      details: deepClone(o.details),
      deliveryAddress: deepClone(o.deliveryAddress),
      checkoutSummary: o.checkoutSummary ? { ...deepClone(o.checkoutSummary), orderId: id } : undefined,
      // Signature benefits are applied automatically — the tailoring queue / Admin read these flags.
      planBenefits: o.planBenefits ?? plan.orderBenefits(),
    };

    // link every material / measurement / design ID to this Order ID, then freeze the lot
    const confirmation = paid && base.checkoutSummary ? buildOrderConfirmation(base, verification ?? { mode: 'demo' }) : undefined;
    const newOrder: Order = {
      ...base,
      measurementSnapshot: deepFreeze(base.measurementSnapshot),
      designStudio: deepFreeze(base.designStudio),
      details: deepFreeze(base.details),
      deliveryAddress: deepFreeze(base.deliveryAddress),
      checkoutSummary: deepFreeze(base.checkoutSummary),
      planBenefits: deepFreeze(base.planBenefits),
      confirmation: deepFreeze(confirmation),
    };

    ordersRef.current = [newOrder, ...ordersRef.current];
    setOrders((prev) => [newOrder, ...prev]);
    plan.adoptDraftPreviews(newOrder.id); // design previews used while customising now count against this order

    if (paid) {
      // confirmation notifications (in-app). SMS / e-mail / push are sent by your server when it receives the order below.
      addNotification({
        title: 'Order confirmed',
        body: `Your order #${newOrder.id} (${newOrder.designName}) is confirmed. We will start work on your outfit.`,
        type: 'order',
        link: `/order-tracking/${newOrder.id}`,
      });
      addNotification({
        title: 'Payment received',
        body: `₹${(newOrder.checkoutSummary?.finalPayable ?? newOrder.amount).toLocaleString('en-IN')} paid for order #${newOrder.id}. We will start work on your outfit.`,
        type: 'order',
        link: `/order-tracking/${newOrder.id}`,
        titleKey: 'notifPaymentReceivedTitle',
        bodyKey: 'notifPaymentReceivedBody',
        params: { id: newOrder.id, amount: (newOrder.checkoutSummary?.finalPayable ?? newOrder.amount).toLocaleString('en-IN') },
      });
      // make the complete order available to authorised Admin users (queued and retried if the network is down)
      if (newOrder.confirmation) submitOrderToAdmin(buildAdminOrderRecord(newOrder)).catch(() => {});
    }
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
      planBenefits: plan.orderBenefits(), // NEW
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

  // Replace the setOrders call with your API call if reviews are stored on a server.
  const submitReview: OrderState['submitReview'] = (id, review) =>
    setOrders((prev) =>
      prev.map((x) => (x.id === id && x.stage === 'Delivered' ? { ...x, review: { ...review, submittedAt: Date.now() } } : x))
    );

  const advanceStage = (id: string) =>
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== id) return o;
        // material-only orders skip the tailoring stages (measurement / cutting / stitching / quality check)
        const path = o.materialOnly ? STAGES.filter((s) => MATERIAL_ONLY_STAGES.includes(s)) : STAGES;
        const idx = path.indexOf(o.stage);
        const next = path[Math.min(idx + 1, path.length - 1)];
        return { ...o, stage: next, stageDates: { ...o.stageDates, [next]: today() } };
      })
    );

  return (
    <OrderContext.Provider value={{ orders, pendingPayments, placeOrder, receiveRepOrder, markPaid, submitRepFeedback, submitDeliveryFeedback, advanceStage, submitReview }}>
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