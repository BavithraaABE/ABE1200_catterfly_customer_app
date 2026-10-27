// LOCATION: src/lib/orderSummary.ts   (NEW file)
// One place that works out every line of the order summary, so Cart and Checkout always show the same numbers.
import { useMemo } from 'react';
import type { Design } from '../types';
import { useMaterials } from '../contexts/MaterialContext';
import { useMeasurement } from '../contexts/MeasurementContext';
import { useCart } from '../contexts/CartContext';
import { useLanguage } from '../contexts/LanguageContext';

/**
 * >>> EDIT YOUR CHARGES HERE <<<
 * Today the design price already covers material + stitching + delivery, so the extra charges are 0
 * (they show as "Included" / "Free"). If you start charging them separately, just change the numbers:
 * they are added to the total automatically in Cart AND Checkout.
 */
export const PRICING = {
  stitching: 0,      // ₹ per garment
  delivery: 0,       // ₹ per order (0 = Free)
  repVisit: 0,       // ₹ for a doorstep representative visit (0 = Free)
  gstRate: 0.05,     // GST %, treated as INCLUDED in the price (shown for information, not added again)
};

/** Tamil for the English data values that appear on the summary (garments, categories, units, payment methods). */
const TA_WORDS: Record<string, string> = {
  'Saree Blouse': 'புடவை ரவிக்கை', 'Blouse': 'ரவிக்கை', 'Kurti': 'குர்தி', 'Lehenga': 'லெஹெங்கா', 'Bridal': 'திருமண உடை',
  'Bridal Saree': 'திருமணப் புடவை', 'Bridal Lehenga': 'திருமண லெஹெங்கா', 'Anarkali': 'அனார்கலி', 'Pant': 'பேன்ட்', 'Chudi': 'சுடிதார்',
  'per metre': 'மீட்டருக்கு', 'per meter': 'மீட்டருக்கு', 'per yard': 'கஜத்திற்கு', 'per piece': 'ஒன்றுக்கு',
  'UPI': 'யூபிஐ', 'Credit / Debit Card': 'கிரெடிட் / டெபிட் கார்டு', 'Net Banking': 'நெட் பேங்கிங்', 'Wallets': 'வாலெட்கள்',
};
export function localize(language: string, v: string): string {
  if (language !== 'ta') return v;
  if (TA_WORDS[v]) return TA_WORDS[v];
  // "per metre" style unit inside a longer string
  return v.replace(/\b(per metre|per meter|per yard|per piece)\b/g, (m) => TA_WORDS[m] ?? m);
}
export function useLocalize() {
  const { language } = useLanguage();
  return (v: string) => localize(language, v);
}

export type MeasurementKind = 'saved' | 'representative' | 'pending';

export interface OrderSummary {
  designId: string;
  designName: string;
  garment: string;
  unitPrice: number;
  quantity: number;
  /** unitPrice × quantity */
  amount: number;
  material: { id?: string; name: string; rate?: string } | null;
  measurementKind: MeasurementKind;
  measurementLabel: string;
  repVisit: { date: string; slot: string; awaitingApproval: boolean } | null;
  stitching: number;
  delivery: number;
  repVisitCharge: number;
  discount: number;
  /** GST that is already inside the total (info only) */
  taxIncluded: number;
  total: number;
}

export function useOrderSummary(design: Design | null | undefined, quantity = 1, discountPct = 0): OrderSummary | null {
  const { getMaterial } = useMaterials();
  const { booking: latest, savedMeasurements } = useMeasurement();
  const { measurementOption } = useCart();
  const { language } = useLanguage();

  return useMemo(() => {
    if (!design) return null;
    const ta = language === 'ta';
    const qty = Math.max(1, quantity);
    const amount = design.price * qty;

    // ---- Material ----
    const materialId = design.materialId ?? design.customDetails?.find((d) => d.materialId)?.materialId;
    const m = getMaterial(materialId);
    const fabricName = design.customDetails?.find((d) => d.materialId)?.value;
    const material = materialId || m
      ? { id: materialId, name: m?.name ?? fabricName ?? materialId ?? '', rate: m ? `₹${m.price.toLocaleString('en-IN')} ${localize(language, m.priceUnit)}` : undefined }
      : null;

    // ---- Measurements ----
    const booking = latest && latest.status !== 'rejected' ? latest : null;
    const repBooking = booking && booking.mode !== 'video' ? booking : null;
    let measurementKind: MeasurementKind = 'pending';
    let measurementLabel = ta ? 'நிலுவையில் உள்ளது' : 'Pending';
    if (repBooking) {
      measurementKind = 'representative';
      measurementLabel = ta ? 'பிரதிநிதி அளவீடு' : 'Representative measurement';
    } else if (measurementOption !== 'book' && savedMeasurements.length > 0) {
      measurementKind = 'saved';
      measurementLabel = `${ta ? 'சேமிக்கப்பட்டது' : 'Saved'} · ${savedMeasurements[0].name}`;
    }

    const repVisit = repBooking
      ? { date: repBooking.date, slot: repBooking.timeSlot, awaitingApproval: repBooking.status === 'pending' }
      : null;

    // ---- Money ----
    const stitching = PRICING.stitching * qty;
    const delivery = PRICING.delivery;
    const repVisitCharge = repVisit ? PRICING.repVisit : 0;
    const discount = Math.round(amount * discountPct);
    const total = Math.max(0, amount + stitching + delivery + repVisitCharge - discount);
    const taxIncluded = Math.round(total - total / (1 + PRICING.gstRate));

    return {
      designId: design.designCode ?? design.id,
      designName: design.name,
      garment: localize(language, design.suitableGarment ?? design.category),
      unitPrice: design.price,
      quantity: qty,
      amount,
      material,
      measurementKind,
      measurementLabel,
      repVisit,
      stitching,
      delivery,
      repVisitCharge,
      discount,
      taxIncluded,
      total,
    };
  }, [design, quantity, discountPct, getMaterial, latest, savedMeasurements, measurementOption, language]);
}

export const rupee = (n: number) => `₹${n.toLocaleString('en-IN')}`;

/** Small bilingual text table for the new summary / payment-success screens (keeps LanguageContext untouched). */
const TEXT = {
  en: {
    summaryTitle: 'Order Summary', design: 'Design', designId: 'Design ID', garment: 'Garment', designPrice: 'Design price',
    material: 'Material', materialId: 'Material ID', materialName: 'Material', qtyPrice: 'Quantity / price', qty: 'Qty',
    measurements: 'Measurements', stitching: 'Stitching', stitchingCharge: 'Stitching charge', repVisit: 'Representative visit',
    visitSlot: 'Visit slot', awaiting: 'Awaiting admin approval', delivery: 'Delivery', deliveryCharge: 'Delivery charge',
    included: 'Included', free: 'Free', notApplicable: 'Not applicable', fabricIncluded: 'Fabric included in design',
    total: 'Total Amount', proceed: 'Proceed to Payment', pickItem: 'Showing summary for', 
    orderAmount: 'Order Amount', taxes: 'Taxes (GST)', discount: 'Discount', pay: 'Pay', processing: 'Processing…',
    breakdown: 'Payment Breakdown', inclTax: 'Incl.',
    viewDesign: 'View this design', viewSummary: 'View order summary', itemOptions: 'Options', cancel: 'Cancel',
    holdHint: 'Tip: tap a design to view it or see its order summary', noItem: 'This item is no longer in your cart.', backToCart: 'Back to Cart', orderThis: 'Order This',
    okTitle: 'Payment Successful', okSub: 'Order Confirmed', okNote: 'We have received your payment and created your order. We will start work on your outfit right away.',
    orderId: 'Order ID', amountPaid: 'Amount paid', paidVia: 'Paid via', paidOn: 'Date', trackOrder: 'Track My Order', backHome: 'Back to Home', viewOrders: 'View All Orders',
  },
  ta: {
    summaryTitle: 'ஆர்டர் சுருக்கம்', design: 'டிசைன்', designId: 'டிசைன் ஐடி', garment: 'ஆடை', designPrice: 'டிசைன் விலை',
    material: 'துணி', materialId: 'துணி ஐடி', materialName: 'துணி', qtyPrice: 'அளவு / விலை', qty: 'எண்ணிக்கை',
    measurements: 'அளவீடுகள்', stitching: 'தையல்', stitchingCharge: 'தையல் கட்டணம்', repVisit: 'பிரதிநிதி வருகை',
    visitSlot: 'வருகை நேரம்', awaiting: 'நிர்வாகியின் ஒப்புதலுக்காக காத்திருக்கிறது', delivery: 'டெலிவரி', deliveryCharge: 'டெலிவரி கட்டணம்',
    included: 'சேர்க்கப்பட்டுள்ளது', free: 'இலவசம்', notApplicable: 'பொருந்தாது', fabricIncluded: 'துணி டிசைன் விலையில் சேர்க்கப்பட்டுள்ளது',
    total: 'மொத்த தொகை', proceed: 'கட்டணத்திற்கு தொடரவும்', pickItem: 'சுருக்கம் காட்டப்படுவது',
    orderAmount: 'ஆர்டர் தொகை', taxes: 'வரிகள் (GST)', discount: 'தள்ளுபடி', pay: 'செலுத்து', processing: 'செயலாக்கம்…',
    breakdown: 'கட்டண விவரம்', inclTax: 'உட்பட',
    viewDesign: 'இந்த டிசைனைப் பார்க்க', viewSummary: 'ஆர்டர் சுருக்கத்தைப் பார்க்க', itemOptions: 'விருப்பங்கள்', cancel: 'ரத்து செய்',
    holdHint: 'குறிப்பு: டிசைனைப் பார்க்க அல்லது ஆர்டர் சுருக்கத்தை அறிய டிசைனைத் தொடவும்', noItem: 'இந்த பொருள் உங்கள் கார்ட்டில் இல்லை.', backToCart: 'கார்ட்டுக்கு திரும்ப', orderThis: 'இதை ஆர்டர் செய்',
    okTitle: 'கட்டணம் வெற்றிகரமாக செலுத்தப்பட்டது', okSub: 'ஆர்டர் உறுதி செய்யப்பட்டது', okNote: 'உங்கள் கட்டணம் பெறப்பட்டு ஆர்டர் உருவாக்கப்பட்டது. உங்கள் ஆடையின் வேலையை உடனே தொடங்குவோம்.',
    orderId: 'ஆர்டர் ஐடி', amountPaid: 'செலுத்திய தொகை', paidVia: 'செலுத்திய முறை', paidOn: 'தேதி', trackOrder: 'ஆர்டரை கண்காணிக்க', backHome: 'முகப்புக்கு செல்', viewOrders: 'அனைத்து ஆர்டர்கள்',
  },
} as const;

export type SummaryTextKey = keyof typeof TEXT['en'];
export function useSummaryText() {
  const { language } = useLanguage();
  const dict = TEXT[language === 'ta' ? 'ta' : 'en'];
  return (k: SummaryTextKey) => dict[k];
}