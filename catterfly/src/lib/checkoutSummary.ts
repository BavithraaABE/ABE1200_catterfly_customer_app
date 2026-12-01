// LOCATION: src/lib/checkoutSummary.ts   (NEW file)
// ONE place that gathers everything about an order at checkout into a single CheckoutOrderSummary, and checks that the pieces agree:
//   Customer ID · Cart ID · Material IDs · product details · quantity · measurement profile + confirmed snapshot · measurement assistance method ·
//   representative booking · video-assistance ticket · selected design IDs · uploaded reference images · stitching instructions ·
//   tailoring charges · discounts / coupons · membership benefits · delivery address · payment details · final payable amount.
// Nothing here reads React state — Checkout passes the values in, so the card on screen and the record saved on the order are always identical.
// It re-uses the existing numbers from lib/orderSummary (useOrderSummary), so no price is calculated twice.
import type {
  Address,
  CheckoutOrderSummary,
  Design,
  DesignStudioSnapshot,
  Measurement,
  MeasurementAssistMethod,
  OrderMeasurementSnapshot,
} from '../types';
import type { Booking } from '../contexts/MeasurementContext';

export interface CheckoutSummaryInput {
  customerId: string;
  cartId: string;
  fromCart: boolean;
  design: Design;
  quantity: number;
  materialOnly: boolean;
  /** Plain garment name shown to the customer, e.g. "Chudi / Salwar" */
  garmentTitle?: string;

  /** profile the customer confirmed for this order (undefined for material-only orders) */
  profile?: Measurement;
  snapshot?: OrderMeasurementSnapshot;
  /** every appointment / ticket on the account, newest first */
  bookings: Booking[];

  /** Design Studio / upload choices frozen on this item (undefined for material-only orders) */
  studio?: DesignStudioSnapshot;

  /** money — all taken from useOrderSummary + checkout state */
  money: {
    amount: number;
    tailoring: number;
    delivery: number;
    repVisitCharge: number;
    taxIncluded: number;
    /** discount actually applied to the order (already capped by useOrderSummary) */
    discountApplied: number;
    total: number;
    couponCode?: string;
    couponSaved: number;
    voucherCode?: string;
    voucherSaved: number;
    memberPercent: number;
    memberSaved: number;
    creditsUsed: number;
    payable: number;
  };

  membership: {
    tier: string;
    freeDelivery: boolean;
    plan: 'essentials' | 'signature';
    pointsMultiplier: number;
    priorityTailoring: boolean;
    priorityRepresentative: boolean;
    pointsToEarn: number;
  };

  address?: Address;
  /** the one-line address text (same wording as the address picker) */
  addressLine?: string;

  payment: { method: string; instrument?: string; status: 'pending' | 'paid'; paidAt?: string };
}

export interface SummaryIssue {
  key: string;
  message: string;
  /** blocking issues keep the Pay button disabled */
  blocking: boolean;
}

const uniq = <T,>(list: (T | undefined | null | '')[]): T[] => Array.from(new Set(list.filter((v): v is T => !!v)));

/** Admin-side Material IDs for this order: the design itself, the chosen fabric, every customisation part and the catalogue base design. */
export function collectMaterialIds(d: Design): string[] {
  return uniq<string>([
    d.materialId,
    ...(d.customDetails?.map((x) => x.materialId) ?? []),
    ...(d.customSelection?.parts.map((p) => p.materialId) ?? []),
    d.customSelection?.baseDesign?.materialId,
  ]);
}

/** Design IDs: the main design plus every catalogue pick / customisation option the customer chose. */
export function collectDesignIds(d: Design, studio?: DesignStudioSnapshot): string[] {
  return uniq<string>([
    d.designCode ?? d.id,
    d.customSelection?.baseDesign ? (d.customSelection.baseDesign.designCode ?? d.customSelection.baseDesign.id) : undefined,
    ...Object.values(d.customSelection?.selectionIds ?? {}),
    ...(studio?.selections.map((s) => s.designId) ?? []),
  ]);
}

/** The appointment / ticket that belongs to the chosen measurement method (rejected requests are ignored). */
function pickBooking(bookings: Booking[], method: MeasurementAssistMethod): Booking | undefined {
  const live = bookings.filter((b) => b.status !== 'rejected');
  if (method === 'video_call') return live.find((b) => b.mode === 'video');
  if (method === 'representative') return live.find((b) => b.mode !== 'video');
  return undefined;
}

export function buildCheckoutSummary(i: CheckoutSummaryInput): CheckoutOrderSummary {
  const { design: d, money: m, studio } = i;
  const method: MeasurementAssistMethod = i.materialOnly ? 'none' : (i.profile?.source ?? 'self');
  const booking = pickBooking(i.bookings, method);

  const instructions: CheckoutOrderSummary['stitchingInstructions'] = [];
  const notes = d.customSelection?.customerNotes?.trim();
  if (!i.materialOnly && notes) instructions.push({ source: 'Final customisation review', text: notes });
  studio?.selections.forEach((s) => {
    const t = s.instructions?.trim();
    if (t) instructions.push({ source: s.categoryTitle, text: t });
  });

  const references: CheckoutOrderSummary['design']['references'] = [];
  studio?.selections.forEach((s) => s.references?.forEach((r) => references.push({ category: s.categoryTitle, id: r.id, name: r.name, uri: r.uri })));

  return {
    customerId: i.customerId,
    cartId: i.cartId,
    fromCart: i.fromCart,
    createdAt: new Date().toISOString(),
    orderType: i.materialOnly ? 'material_only' : 'material_and_stitching',
    items: [
      {
        designId: d.designCode ?? d.id,
        designName: d.name,
        category: d.category,
        garment: i.garmentTitle ?? d.suitableGarment,
        materialIds: collectMaterialIds(d),
        unitPrice: d.price,
        quantity: i.quantity,
        lineAmount: m.amount,
      },
    ],
    measurement: {
      method,
      ...(i.materialOnly || !i.profile
        ? {}
        : { profileId: i.profile.id, profileName: i.profile.name, profileVersion: i.profile.version ?? 1, snapshot: i.snapshot }),
    },
    ...(method === 'representative' && booking
      ? {
          representativeBooking: {
            bookingId: booking.id,
            status: booking.status,
            date: booking.date,
            timeSlot: booking.timeSlot,
            address: booking.address,
            pincode: booking.pincode ?? booking.addressDetails?.pincode,
            contactNumber: booking.contactNumber,
          },
        }
      : {}),
    ...(method === 'video_call' && booking?.ticketId
      ? {
          videoAssistance: {
            ticketId: booking.ticketId,
            bookingId: booking.id,
            status: booking.status,
            preferredDate: booking.preferredDate,
            preferredSlot: booking.preferredSlot,
            scheduledDate: booking.scheduledDate,
            scheduledSlot: booking.scheduledSlot,
            meetingLink: booking.meetingLink,
            note: booking.requestNote,
          },
        }
      : {}),
    design: {
      selectedDesignIds: collectDesignIds(d, studio),
      references,
      reviewStatus: studio?.reviewStatus,
    },
    stitchingInstructions: instructions,
    charges: {
      itemsAmount: m.amount,
      tailoring: m.tailoring,
      delivery: m.delivery,
      representativeVisit: m.repVisitCharge,
      taxIncluded: m.taxIncluded,
      additionalChargePending: studio?.additionalCharge ?? d.designStudio?.additionalCharge ?? 0,
    },
    discounts: {
      // a free-delivery coupon / voucher saves ₹0 here but is still recorded
      ...(m.couponCode ? { coupon: { code: m.couponCode, amount: m.couponSaved } } : {}),
      ...(m.voucherCode ? { voucher: { code: m.voucherCode, amount: m.voucherSaved } } : {}),
      memberDiscount: { percent: m.memberPercent, amount: m.memberSaved },
      creditsUsed: m.creditsUsed,
      totalSaved: m.discountApplied + m.creditsUsed,
    },
    membership: {
      tier: i.membership.tier,
      memberDiscountPercent: m.memberPercent,
      freeDelivery: i.membership.freeDelivery,
      plan: i.membership.plan,
      pointsMultiplier: i.membership.pointsMultiplier,
      priorityTailoring: i.membership.priorityTailoring,
      priorityRepresentative: i.membership.priorityRepresentative,
      pointsToEarn: i.membership.pointsToEarn,
    },
    ...(i.address
      ? {
          deliveryAddress: {
            id: i.address.id,
            label: i.address.label,
            line: i.addressLine ?? i.address.line1,
            city: i.address.city,
            pincode: i.address.pincode,
            instructions: i.address.instructions,
          },
        }
      : {}),
    payment: {
      method: i.payment.method,
      instrument: i.payment.instrument,
      creditsUsed: m.creditsUsed,
      amountPaid: m.payable,
      currency: 'INR',
      status: i.payment.status,
      paidAt: i.payment.paidAt,
    },
    finalPayable: m.payable,
  };
}

/**
 * Cross-checks the summary so a mismatch is caught BEFORE money is taken.
 * blocking = true -> Pay stays disabled and the reason is shown in the summary card.
 */
export function validateCheckoutSummary(s: CheckoutOrderSummary, ctx: { userCustomerId: string; materialOnly: boolean; /** false for designs that have no garment measurement (e.g. Lehenga / Bridal) */ needsMeasurement: boolean }): SummaryIssue[] {
  const out: SummaryIssue[] = [];
  const block = (key: string, message: string) => out.push({ key, message, blocking: true });
  const warn = (key: string, message: string) => out.push({ key, message, blocking: false });

  if (!s.customerId) block('customer', 'Your Customer ID is not available yet. Please log in again.');
  if (s.customerId && s.customerId !== ctx.userCustomerId) block('customer-mismatch', 'The Customer ID on this order does not match your account.');
  if (!s.cartId) block('cart', 'The cart reference is missing. Please reopen your cart.');
  if (!s.items.length || s.items.some((it) => !it.designId || it.quantity < 1)) block('items', 'The item or its quantity is missing.');
  if (!s.deliveryAddress) block('address', 'Choose a delivery address.');

  if (!ctx.materialOnly) {
    const snap = s.measurement.snapshot;
    if (ctx.needsMeasurement && (!s.measurement.profileId || !snap)) block('measurement', 'Confirm a measurement profile for this order.');
    if (snap?.customerId && snap.customerId !== s.customerId) block('measurement-owner', 'The measurement profile belongs to a different customer account.');
    if (s.measurement.method === 'representative' && !s.representativeBooking) warn('rep-booking', 'No representative booking is linked to these measurements.');
    if (s.measurement.method === 'video_call' && !s.videoAssistance) warn('video-ticket', 'No video-assistance ticket is linked to these measurements.');
    const rep = s.representativeBooking;
    if (rep && rep.status === 'pending') warn('rep-pending', 'Your representative visit is still waiting for approval.');
    if (s.videoAssistance?.status === 'pending') warn('video-pending', 'Your video-assistance ticket is still waiting to be scheduled.');
  }

  // the money must add up exactly
  const it = s.items[0];
  const discountApplied = s.discounts.totalSaved - s.discounts.creditsUsed;
  const expectedTotal = Math.max(0, s.charges.itemsAmount + s.charges.tailoring + s.charges.delivery + s.charges.representativeVisit - discountApplied);
  if (it && it.lineAmount !== it.unitPrice * it.quantity) block('line-amount', 'The item amount does not match its price × quantity.');
  if (s.finalPayable !== Math.max(0, expectedTotal - s.discounts.creditsUsed)) block('total', 'The amounts do not add up. Please refresh the order summary.');
  if (s.payment.amountPaid !== s.finalPayable) block('payment-amount', 'The payment amount does not match the final payable amount.');

  return out;
}