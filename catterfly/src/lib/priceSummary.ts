// LOCATION: src/lib/priceSummary.ts   (NEW file)
// Turns the CheckoutOrderSummary (built by lib/checkoutSummary.ts) into the separate lines of the Price Summary:
//   Material cost · Stitching charges · Additional design charges · Service charges · Delivery charges · Discounts / coupons · Taxes · Final payable.
// Pure function — it only READS numbers that already exist on the summary, so nothing is calculated twice and the card
// always matches the amount that is actually charged.
import type { CheckoutOrderSummary } from '../types';

export type PriceTone = 'normal' | 'ok' | 'warn' | 'muted';

export interface PriceLine {
  key: string;
  label: string;
  /** rupees when the line is a real amount; undefined when the line shows text only (Included / Free / Not applicable) */
  amount?: number;
  /** text shown instead of an amount, or next to it */
  text?: string;
  /** small grey explanation under the label */
  note?: string;
  /** true = this amount is taken OFF the total */
  negative?: boolean;
  tone: PriceTone;
}

export interface PriceSummaryData {
  /** the cost lines that add up to `subtotal` */
  charges: PriceLine[];
  subtotal: number;
  discounts: PriceLine[];
  discountTotal: number;
  /** subtotal − discounts */
  orderTotal: number;
  /** GST already inside the total (information only — not added again) */
  tax: PriceLine;
  credits?: PriceLine;
  finalPayable: number;
  /** label of the last row: "Amount to Pay" when credits were used, otherwise "Final Payable Amount" */
  finalLabel: string;
  /** true when the lines above add up exactly to finalPayable */
  consistent: boolean;
}

export function buildPriceSummary(s: CheckoutOrderSummary): PriceSummaryData {
  const c = s.charges;
  const d = s.discounts;
  const item = s.items[0];
  const qty = item?.quantity ?? 1;
  const materialOnly = s.orderType === 'material_only';

  // ---- cost lines ----
  const material: PriceLine = {
    key: 'material',
    label: 'Material cost',
    amount: c.itemsAmount,
    note: qty > 1 ? `${qty} × ₹${(item?.unitPrice ?? 0).toLocaleString('en-IN')}` : undefined,
    tone: 'normal',
  };

  const stitching: PriceLine = materialOnly
    ? { key: 'stitching', label: 'Stitching charges', text: 'Not applicable', note: 'Unstitched fabric only', tone: 'muted' }
    : c.tailoring > 0
      ? { key: 'stitching', label: 'Stitching charges', amount: c.tailoring, tone: 'normal' }
      : { key: 'stitching', label: 'Stitching charges', text: 'Included', tone: 'muted' };

  // Extra charge CATTERFLY sets after reviewing uploaded designs. It is NOT part of this payment (it is confirmed and collected later),
  // so it is shown on its own and is never added to the amount below.
  const pending = c.additionalChargePending;
  const additional: PriceLine = materialOnly
    ? { key: 'additional', label: 'Additional design charges', text: 'Not applicable', tone: 'muted' }
    : pending > 0
      ? { key: 'additional', label: 'Additional design charges', amount: pending, note: 'Set after design review — not in this payment', tone: 'warn' }
      : s.design.reviewStatus === 'pending_review'
        ? { key: 'additional', label: 'Additional design charges', text: 'After review', note: 'CATTERFLY will confirm if any extra applies', tone: 'warn' }
        : { key: 'additional', label: 'Additional design charges', text: '₹0', tone: 'muted' };

  const hasVisit = !!s.representativeBooking || !!s.videoAssistance;
  const service: PriceLine = c.representativeVisit > 0
    ? { key: 'service', label: 'Service charges', amount: c.representativeVisit, note: 'Representative visit', tone: 'normal' }
    : hasVisit
      ? { key: 'service', label: 'Service charges', text: 'Free', note: s.representativeBooking ? 'Representative visit' : 'Video-call assistance', tone: 'ok' }
      : { key: 'service', label: 'Service charges', text: 'Not applicable', tone: 'muted' };

  const delivery: PriceLine = c.delivery > 0
    ? { key: 'delivery', label: 'Delivery charges', amount: c.delivery, tone: 'normal' }
    : { key: 'delivery', label: 'Delivery charges', text: 'Free', tone: 'ok' };

  const charges = [material, stitching, additional, service, delivery];
  // additional design charges are not part of this payment, so they do not enter the sum
  const subtotal = c.itemsAmount + c.tailoring + c.delivery + c.representativeVisit;

  // ---- discounts / coupons ----
  const discounts: PriceLine[] = [];
  if (d.coupon) {
    discounts.push(d.coupon.amount > 0
      ? { key: 'coupon', label: `Coupon ${d.coupon.code}`, amount: d.coupon.amount, negative: true, tone: 'ok' }
      : { key: 'coupon', label: `Coupon ${d.coupon.code}`, text: 'Free delivery', tone: 'ok' });
  }
  if (d.voucher) {
    discounts.push(d.voucher.amount > 0
      ? { key: 'voucher', label: `Reward voucher ${d.voucher.code}`, amount: d.voucher.amount, negative: true, tone: 'ok' }
      : { key: 'voucher', label: `Reward voucher ${d.voucher.code}`, text: 'Free delivery', tone: 'ok' });
  }
  if (d.memberDiscount.amount > 0) {
    discounts.push({ key: 'member', label: `${s.membership.tier} member discount (${d.memberDiscount.percent}%)`, amount: d.memberDiscount.amount, negative: true, tone: 'ok' });
  }
  if (!discounts.length) discounts.push({ key: 'none', label: 'Discounts / coupons', text: '₹0', tone: 'muted' });

  const discountTotal = d.totalSaved - d.creditsUsed;
  const orderTotal = Math.max(0, subtotal - discountTotal);

  const tax: PriceLine = { key: 'tax', label: 'Taxes (GST)', amount: c.taxIncluded, text: `Incl. ₹${c.taxIncluded.toLocaleString('en-IN')}`, note: 'Already included in the amounts above', tone: 'muted' };

  const credits: PriceLine | undefined = d.creditsUsed > 0
    ? { key: 'credits', label: 'CATTERFLY Credits', amount: d.creditsUsed, negative: true, tone: 'ok' }
    : undefined;

  const expected = Math.max(0, orderTotal - d.creditsUsed);

  return {
    charges,
    subtotal,
    discounts,
    discountTotal,
    orderTotal,
    tax,
    credits,
    finalPayable: s.finalPayable,
    finalLabel: d.creditsUsed > 0 ? 'Amount to Pay' : 'Final Payable Amount',
    consistent: expected === s.finalPayable,
  };
}