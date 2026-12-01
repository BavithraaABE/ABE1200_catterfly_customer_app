// LOCATION: src/pages/Checkout.tsx   (REPLACE the existing file)
// CHANGE (criterion 16 · per-item measurement): the profile is chosen / confirmed PER CART ITEM — it starts from this item's own Design.measurementRef, confirming it here saves it on the item
//         (CartContext.setItemMeasurement), and a profile that has a newer version than the one confirmed must be confirmed again. Everything else in this file is unchanged.
// NEEDS: src/contexts/CartContext.tsx + src/types/index.ts (updated).
// CHANGE (Order confirmation): the order is created ONLY after the payment is verified (verifyPayment -> your server confirms it with the gateway).
//         If verification fails the customer sees why and no order is made. A double tap can never create two orders (idempotency key + in-flight guard).
//         The verified payment reference and the server's Order ID (if any) go to placeOrder, which freezes + links everything to the Order ID.
//         NEEDS: src/lib/orderConfirmation.ts (new), src/contexts/OrderContext.tsx (updated), src/types/index.ts (updated).
// CHANGE (ONE consolidated order summary): everything about the order is now gathered into a single CheckoutOrderSummary (lib/checkoutSummary.ts) and shown
//         in ONE card (components/CheckoutSummaryCard.tsx, which replaces the old "Payment Breakdown" block): Customer ID, Cart ID, Material IDs, product +
//         quantity, measurement profile + confirmed snapshot, measurement assistance method, representative booking, video-assistance ticket, selected design
//         IDs, uploaded reference images, stitching instructions, tailoring charge, coupon / voucher / member discount, membership benefits, delivery address,
//         payment details and the final payable amount. The SAME object is saved on the order (order.checkoutSummary) when payment succeeds.
//         * the delivery address is now chosen for EVERY order (before: material-only orders only).
//         * Pay stays disabled while the summary has a blocking mismatch (missing Customer / Cart ID, wrong owner, unconfirmed measurements, amounts that don't add up).
// NEEDS: src/lib/checkoutSummary.ts (new), src/components/CheckoutSummaryCard.tsx (new), CartContext.cartId, Order.checkoutSummary in src/types/index.ts,
//        DeliveryAddressPicker (new optional `materialOnly` prop).
// CHANGE (unified cart): the order's uploaded references come from the cart item being paid for (Design.designStudio), not from shared state.
// CHANGE (Pay button): a measurement confirmed in the measurement step (also a General profile) is accepted + pre-confirmed here, so Pay is enabled.
// CHANGE (Design Studio): the customer's Design Studio choices (catalogue designs / uploaded references) are saved on the order (order.designStudio).
// CHANGE (Measurement Profile requirements): only APPROVED profiles can be picked for an order (team submissions still awaiting the customer's
//         approval, or rejected, are not offered); the order-specific snapshot now also keeps version, customer ID and who recorded it;
//         source wording comes from lib/measurementSource (adds 'Video-call assisted').
// CHANGE (Payments + Rewards at checkout):
//   * Payment methods now show the customer's SAVED options: saved UPI IDs, saved cards, linked wallets (Profile → Payments),
//     with "Add" shortcuts. Methods the business switched off in the payment config are hidden.
//   * CATTERFLY Credits: a switch that pays part (or all) of the order from the credits balance.
//   * "Offers & Rewards": every available offer, member benefit and reward voucher is listed WITH the amount it saves.
//     Tap one and the total drops straight away (tap again to remove). Locked offers say how much more to add.
//   * Payment Breakdown now lists each saving on its own line; the Pay button shows the old price struck out.
//   * Refund Details and Payment History appear here ONLY where they apply (an open refund / earlier payments).
//     The Profile → Payments pages are NOT changed.
// CHANGE (material-only): a material-only order now shows a DELIVERY ADDRESS step (saved addresses / add new) before payment; the order
//         stores the chosen address. Still no measurements, representative, design or stitching steps for material-only orders.
// NEEDS: src/components/DeliveryAddressPicker.tsx (new), Order.deliveryAddress in src/types/index.ts, src/lib/offerRules.ts.
// EARLIER: member discount, free delivery and CFR-… reward vouchers reduce the total; "Order Material Only" orders are saved with
//         materialOnly: true; custom designs are saved with isCustom + their design details.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, Check, Coins, CreditCard, Gift, Landmark, Lock, Receipt, RotateCcw, Smartphone, Tag, Wallet } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { Page } from '../components/layout';
import { RefundPill, StatusPill, fmtDate } from '../components/paymentParts';
import { usePayment, type PaymentMethod } from '../contexts/PaymentContext';
import { useOffers } from '../contexts/OffersContext';
import { usePaymentsHub } from '../contexts/PaymentsHubContext';
import { useRewards } from '../contexts/RewardsContext';
import { useCart } from '../contexts/CartContext';
import { useDesignStudio } from '../contexts/DesignStudioContext'; // NEW
import { useMeasurement } from '../contexts/MeasurementContext';
import { fieldsByGarment, garmentInfo } from '../data/measurementFields';
import type { GarmentType, Measurement, OrderMeasurementSnapshot } from '../types';
import { useOrders } from '../contexts/OrderContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useMaterials } from '../contexts/MaterialContext';
import { useUser } from '../contexts/UserContext';
import { DeliveryAddressPicker, addressLine } from '../components/DeliveryAddressPicker';
import { CheckoutSummaryCard } from '../components/CheckoutSummaryCard'; // NEW: the one consolidated order summary
import { buildCheckoutSummary, validateCheckoutSummary } from '../lib/checkoutSummary'; // NEW
import { verifyPayment } from '../lib/orderConfirmation'; // NEW: payment verification before the order is created
import { useNavigate } from '../nav/router';
import { rupee, useOrderSummary, useSummaryText } from '../lib/orderSummary';
import { isVoucherCode, useMemberPricing } from '../lib/memberPricing';
import { usePlanMembership } from '../contexts/MembershipPlanContext'; // NEW
import { useMembership } from '../lib/membership';
import { offerBenefit } from '../lib/offerRules';
import { cardLabel, isCardExpired, maskVpa } from '../lib/paymentGateway';
import { C, gld, ink, roy } from '../theme';
import { Button, Field, Toggle, Txt } from '../ui';
import { isUsable, sourceLabel } from '../lib/measurementSource';

/* ---------------- text (English + Tamil) ---------------- */
const TEXT = {
  en: {
    offersRewards: 'Offers & Rewards', youSave: 'You save', tapToApply: 'Tap an offer to reduce your total',
    save: 'Save', apply: 'Apply', applied: 'Applied', remove: 'Remove', best: 'BEST SAVING', freeDelivery: 'Free delivery',
    addMore: 'Add', toUnlock: 'more to unlock', notForGarment: 'Not valid for this item', endsIn: 'Ends in', hours: 'h',
    vouchers: 'Your reward vouchers', validTill: 'Valid till', earn: "You'll earn about", points: 'reward points on this order',
    member: 'member discount', memberOff: 'off applied automatically', memberShip: 'Free delivery included with your level',
    useCredits: 'Use CATTERFLY Credits', creditsAvail: 'available', creditsApplied: 'Applying', creditsAll: 'Your credits cover the full amount',
    savedUpi: 'Saved UPI IDs', savedCards: 'Saved cards', addUpi: 'Add a UPI ID', addCard: 'Add a card', expired: 'Expired',
    upiHint: 'No saved UPI ID — pick your UPI app on the next step.', cardHint: 'Use a new card — entered securely with our payment partner.',
    bankHint: "You'll choose your bank securely on the next step.", walletsLinked: 'Linked wallets', link: 'Link', balance: 'Balance',
    walletHint: 'No wallet linked — you can pay with any wallet on the next step.',
    refunds: 'Refund Details', refundTo: 'to', expectedBy: 'Expected by', viewRefunds: 'View all refunds',
    recent: 'Recent payment', viewHistory: 'Payment History',
    offerLine: 'Offer', voucherLine: 'Reward voucher', creditsLine: 'CATTERFLY Credits', toPay: 'Amount to Pay',
    mInvalidMin: 'This offer needs a bigger order. Add', mInvalidCat: 'This offer is not valid for this item.', mInvalid: 'Could not apply this code.',
  },
  ta: {
    offersRewards: 'சலுகைகள் & ரிவார்டுகள்', youSave: 'நீங்கள் சேமிப்பது', tapToApply: 'தொகையைக் குறைக்க ஒரு சலுகையைத் தொடவும்',
    save: 'சேமிப்பு', apply: 'பயன்படுத்து', applied: 'பயன்படுத்தப்பட்டது', remove: 'நீக்கு', best: 'அதிக சேமிப்பு', freeDelivery: 'இலவச டெலிவரி',
    addMore: 'மேலும்', toUnlock: 'சேர்த்தால் கிடைக்கும்', notForGarment: 'இந்த பொருளுக்கு பொருந்தாது', endsIn: 'முடிவதற்கு', hours: 'மணி',
    vouchers: 'உங்கள் ரிவார்டு வவுச்சர்கள்', validTill: 'செல்லுபடியாகும் தேதி', earn: 'இந்த ஆர்டரில் நீங்கள் பெறுவது சுமார்', points: 'ரிவார்டு புள்ளிகள்',
    member: 'உறுப்பினர் தள்ளுபடி', memberOff: 'தானாகவே சேர்க்கப்பட்டது', memberShip: 'உங்கள் நிலைக்கு இலவச டெலிவரி உண்டு',
    useCredits: 'CATTERFLY கிரெடிட்களைப் பயன்படுத்து', creditsAvail: 'உள்ளது', creditsApplied: 'பயன்படுத்தப்படுவது', creditsAll: 'உங்கள் கிரெடிட்கள் முழுத் தொகையையும் ஈடுசெய்கின்றன',
    savedUpi: 'சேமித்த UPI ஐடிகள்', savedCards: 'சேமித்த கார்டுகள்', addUpi: 'UPI ஐடி சேர்க்க', addCard: 'கார்டு சேர்க்க', expired: 'காலாவதி',
    upiHint: 'சேமித்த UPI ஐடி இல்லை — அடுத்த படியில் உங்கள் UPI ஆப்பைத் தேர்வு செய்யவும்.', cardHint: 'புதிய கார்டைப் பயன்படுத்தவும் — பாதுகாப்பாக உள்ளிடப்படும்.',
    bankHint: 'அடுத்த படியில் உங்கள் வங்கியைப் பாதுகாப்பாகத் தேர்வு செய்யலாம்.', walletsLinked: 'இணைத்த வாலெட்கள்', link: 'இணை', balance: 'இருப்பு',
    walletHint: 'வாலெட் இணைக்கப்படவில்லை — அடுத்த படியில் எந்த வாலெட்டையும் பயன்படுத்தலாம்.',
    refunds: 'பணத்திரும்ப விவரங்கள்', refundTo: 'செல்லும் இடம்', expectedBy: 'எதிர்பார்க்கப்படும் தேதி', viewRefunds: 'அனைத்து பணத்திரும்பங்கள்',
    recent: 'சமீபத்திய கட்டணம்', viewHistory: 'கட்டண வரலாறு',
    offerLine: 'சலுகை', voucherLine: 'ரிவார்டு வவுச்சர்', creditsLine: 'CATTERFLY கிரெடிட்கள்', toPay: 'செலுத்த வேண்டிய தொகை',
    mInvalidMin: 'இந்த சலுகைக்கு பெரிய ஆர்டர் தேவை. மேலும் சேர்க்கவும்', mInvalidCat: 'இந்த பொருளுக்கு இந்த சலுகை பொருந்தாது.', mInvalid: 'இந்த குறியீட்டைப் பயன்படுத்த முடியவில்லை.',
  },
} as const;

const methods: { key: PaymentMethod; icon: typeof Smartphone; labelKey: 'methodUpi' | 'methodCard' | 'methodNetBanking' | 'methodWallets' }[] = [
  { key: 'UPI', icon: Smartphone, labelKey: 'methodUpi' },
  { key: 'Credit / Debit Card', icon: CreditCard, labelKey: 'methodCard' },
  { key: 'Net Banking', icon: Landmark, labelKey: 'methodNetBanking' },
  { key: 'Wallets', icon: Wallet, labelKey: 'methodWallets' },
];

/** Small round radio used for the saved cards / UPI IDs / wallets. */
function Radio({ on }: { on: boolean }) {
  return (
    <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: on ? C.goldDark : roy(0.25), alignItems: 'center', justifyContent: 'center' }}>
      {on ? <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: C.goldDark }} /> : null}
    </View>
  );
}

function Choice({ on, disabled, onPress, title, sub, right }: { on: boolean; disabled?: boolean; onPress: () => void; title: string; sub?: string; right?: string }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityState={{ selected: on, disabled }}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, opacity: disabled ? 0.5 : 1 }}
    >
      <Radio on={on} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt style={{ fontSize: 13.5 }}>{title}</Txt>
        {sub ? <Txt style={{ fontSize: 11, color: ink(0.5), marginTop: 1 }}>{sub}</Txt> : null}
      </View>
      {right ? <Txt style={{ fontSize: 11.5, color: ink(0.55) }}>{right}</Txt> : null}
    </Pressable>
  );
}

function LinkRow({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 10 }}>
      <Txt style={{ fontSize: 12.5, fontWeight: '600', color: C.goldDark }}>+ {label}</Txt>
    </Pressable>
  );
}

function Chip({ text, tone = 'ok' }: { text: string; tone?: 'ok' | 'gold' | 'muted' }) {
  const fg = tone === 'ok' ? '#047857' : tone === 'gold' ? C.goldDark : ink(0.5);
  const bg = tone === 'ok' ? '#ecfdf5' : tone === 'gold' ? gld(0.16) : ink(0.06);
  return (
    <View style={{ borderRadius: 999, backgroundColor: bg, paddingHorizontal: 9, paddingVertical: 3 }}>
      <Txt style={{ fontSize: 11, fontWeight: '700', color: fg }}>{text}</Txt>
    </View>
  );
}

export default function Checkout() {
  const navigate = useNavigate();
  const { method, setMethod, payNow, processing } = usePayment();
  const { offers, appliedCode, applyCode, clearCode } = useOffers();
  const { selectedDesign, items, clearCart, removeFromCart, orderMode, cartId, setItemMeasurement } = useCart(); // cartId = NEW · setItemMeasurement = NEW (per-item measurement)
  const studio = useDesignStudio(); // NEW: Design Studio choices saved against the order
  const { placeOrder } = useOrders();
  const plan = usePlanMembership(); // NEW: Signature points bonus is shown here and applied when the order is placed
  const { savedMeasurements, confirmedMeasurements, bookings } = useMeasurement(); // bookings = representative visits + video tickets (NEW)
  const { t, language } = useLanguage();
  const { ensureInStock } = useMaterials();
  const { addresses, user } = useUser(); // user.customerId = NEW
  const { config, cards, upi, wallets, credits, transactions, refunds, fmt } = usePaymentsHub();
  const { redemptions, rules } = useRewards();
  const membership = useMembership();
  const x = useSummaryText();
  const L = TEXT[language === 'ta' ? 'ta' : 'en'];
  const [promo, setPromo] = useState('');
  const [promoMsg, setPromoMsg] = useState('');
  const [useCredits, setUseCredits] = useState(false);
  const [payError, setPayError] = useState(''); // NEW: why a payment could not be verified
  const [verifying, setVerifying] = useState(false); // NEW
  const payKey = useRef(`pay_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`); // NEW: same key on every retry of this payment
  const confirming = useRef(false); // NEW: blocks a second tap while an order is being confirmed
  const [cardId, setCardId] = useState<string | null>(null);
  const [upiId, setUpiId] = useState<string | null>(null);
  const [walletId, setWalletId] = useState<string | null>(null);
  const [deliveryAddressId, setDeliveryAddressId] = useState<string | null>(null);
  const [selectedMeasurementId, setSelectedMeasurementId] = useState<string | null>(null);
  const [measurementConfirmedId, setMeasurementConfirmedId] = useState<string | null>(null);
  const [measurementConfirmedAt, setMeasurementConfirmedAt] = useState<string | null>(null);
  const [confirmedMeasurementValues, setConfirmedMeasurementValues] = useState<Record<string, number> | null>(null);

  const quantity = items.find((i) => i.design.id === selectedDesign?.id)?.quantity ?? 1;
  const materialOnly = orderMode === 'material' && selectedDesign?.category === 'Chudi';
  const deliveryAddress = addresses.find((a) => a.id === deliveryAddressId); // required for every order
  const baseAmount = (selectedDesign?.price ?? 0) * quantity; // before any discount — used to decide which offers unlock
  const category = selectedDesign?.category;
  const orderGarment: GarmentType | null = useMemo(() => {
    const value = String(category ?? '').toLowerCase();
    if (value.includes('blouse')) return 'blouse';
    if (value.includes('chudi') || value.includes('salwar')) return 'chudi';
    if (value.includes('bottom') || value.includes('pant')) return 'pant';
    if (value.includes('kurti') || value.includes('top')) return 'top';
    return null;
  }, [category]);
  // PAYMENT FIX: a measurement the customer already confirmed on the "How would you like to provide measurements?" screen — including a
  // GENERAL (not garment-specific) profile such as "My Measurements" — now counts here. Before, only a profile saved for this exact garment
  // (e.g. Chudi / Salwar) was listed, so Pay stayed disabled with "No chudi / salwar measurement profile is saved yet".
  const orderProfiles = useMemo(() => {
    if (!orderGarment) return [] as Measurement[];
    const time = (m: Measurement) => (m.submittedAt ? new Date(m.submittedAt).getTime() : 0);
    const isConfirmed = (m: Measurement) => confirmedMeasurements.some((c) => c.id === m.id);
    return savedMeasurements
      .filter((m) => (m.garment === orderGarment || !m.garment) && isUsable(m))
      .sort((a, b) => Number(isConfirmed(b)) - Number(isConfirmed(a)) || Number(b.garment === orderGarment) - Number(a.garment === orderGarment) || time(b) - time(a));
  }, [orderGarment, savedMeasurements, confirmedMeasurements]);
  // criterion 16: this item's own confirmed profile (Design.measurementRef) is the starting choice, not whatever another cart item used
  const boundRef = selectedDesign?.measurementRef;
  const selectedProfile: Measurement | undefined = orderProfiles.find((m) => m.id === (selectedMeasurementId ?? boundRef?.profileId)) ?? orderProfiles[0];
  /** remember the confirmed profile on THIS cart item (so leaving checkout and coming back keeps it) */
  const bindProfile = (m: Measurement) => { if (selectedDesign) setItemMeasurement(selectedDesign.id, { profileId: m.id, name: m.name, version: m.version ?? 1, source: m.source, confirmedAt: new Date().toISOString() }); };
  const isMeasurementConfirmed = !!selectedProfile && measurementConfirmedId === selectedProfile.id;

  // Changing the selected profile invalidates the previous confirmation.
  useEffect(() => {
    if (measurementConfirmedId && measurementConfirmedId !== selectedProfile?.id) {
      setMeasurementConfirmedId(null);
      setMeasurementConfirmedAt(null);
      setConfirmedMeasurementValues(null);
    }
  }, [measurementConfirmedId, selectedProfile?.id]);

  // The customer already reviewed and confirmed this profile in the measurement step ("Confirm & use"), so it is pre-confirmed here.
  // They can still pick another profile below, which then needs its own confirmation.
  useEffect(() => {
    if (!selectedProfile || measurementConfirmedId) return;
    // an item with its own bound profile is pre-confirmed only for THAT profile at the version the customer confirmed (a newer version must be re-confirmed);
    // an item with none falls back to the shared confirmed list, as before
    const ok = boundRef ? boundRef.profileId === selectedProfile.id && boundRef.version === (selectedProfile.version ?? 1) : confirmedMeasurements.some((c) => c.id === selectedProfile.id);
    if (ok) {
      setMeasurementConfirmedId(selectedProfile.id);
      setMeasurementConfirmedAt(boundRef?.confirmedAt ?? new Date().toISOString());
      setConfirmedMeasurementValues({ ...selectedProfile.values });
    }
  }, [selectedProfile, measurementConfirmedId, confirmedMeasurements, boundRef]);

  const mp = useMemberPricing({ memberDiscountApplies: !materialOnly });

  // the offer the customer tapped (or applied on the Offers page) — only counts while the order qualifies for it
  const promoBenefit = useMemo(() => (appliedCode ? offerBenefit(appliedCode, baseAmount, category) : null), [appliedCode, baseAmount, category]);
  const promoPercent = promoBenefit?.eligible ? promoBenefit.percent : 0;
  const promoFlat = promoBenefit?.eligible ? promoBenefit.flat : 0;
  const promoFreeShip = !!promoBenefit?.eligible && promoBenefit.freeShip;

  const s = useOrderSummary(selectedDesign, quantity, promoPercent + mp.memberFraction, {
    voucherRupees: mp.voucherRupees + promoFlat,
    freeDelivery: mp.freeDelivery || promoFreeShip,
  });
  const total = s?.total ?? 0;

  /* ---- each saving on its own line ---- */
  const amount = s?.amount ?? 0;
  const promoSaved = Math.round(amount * promoPercent) + promoFlat;
  const memberSaved = Math.round(amount * mp.memberFraction);
  const voucherSaved = mp.voucherRupees;
  const discountSaved = s?.discount ?? 0;

  /* ---- CATTERFLY Credits ---- */
  const creditsOn = config.methods.credits.enabled && credits.balance > 0;
  const creditsUsed = useCredits && creditsOn ? Math.min(Math.floor(credits.balance), total) : 0;
  const payable = Math.max(0, total - creditsUsed);
  const creditsCoverAll = creditsUsed > 0 && payable === 0;
  const totalSaved = discountSaved + creditsUsed; // shown as "You save"
  const beforeOffers = total + discountSaved; // the price before offers, for the struck-out amount

  /* ---- payment methods the business has switched on ---- */
  const cfg = config.methods;
  const available = useMemo(
    () =>
      methods.filter(({ key }) => {
        if (key === 'UPI') return cfg.upi.enabled;
        if (key === 'Credit / Debit Card') return cfg.cards.enabled;
        if (key === 'Wallets') return cfg.wallets.enabled && cfg.wallets.providers.some((p) => p.enabled);
        return true;
      }),
    [cfg],
  );
  useEffect(() => {
    if (available.length && !available.some((a) => a.key === method)) setMethod(available[0].key);
  }, [available, method, setMethod]);

  // default selections: the customer's default card / UPI ID / first linked wallet
  useEffect(() => {
    if (cardId && cards.some((c) => c.id === cardId && !isCardExpired(c))) return;
    setCardId((cards.find((c) => c.isDefault && !isCardExpired(c)) ?? cards.find((c) => !isCardExpired(c)))?.id ?? null);
  }, [cards, cardId]);
  useEffect(() => {
    if (upiId && upi.some((u) => u.id === upiId)) return;
    setUpiId((upi.find((u) => u.isDefault) ?? upi[0])?.id ?? null);
  }, [upi, upiId]);
  useEffect(() => {
    if (walletId && wallets.some((w) => w.providerId === walletId)) return;
    setWalletId(wallets[0]?.providerId ?? null);
  }, [wallets, walletId]);

  /* ---- offers: what each is worth on THIS order ---- */
  const now = Date.now();
  const offerRows = useMemo(() => {
    const t0 = Date.now();
    const rows = offers
      .filter((o) => !o.expiresAt || o.expiresAt > t0)
      .map((o) => ({ offer: o, b: offerBenefit(o.code, baseAmount, category) }));
    const bestSaving = Math.max(0, ...rows.filter((r) => r.b.eligible).map((r) => r.b.saving));
    return rows
      .map((r) => ({ ...r, best: r.b.eligible && r.b.saving > 0 && r.b.saving === bestSaving }))
      .sort((a, b) => Number(b.b.eligible) - Number(a.b.eligible) || b.b.saving - a.b.saving);
  }, [offers, baseAmount, category]);

  const vouchers = redemptions.filter((r) => !r.usedAt && r.validUntil > now && r.kind !== 'other');

  const spb = rules.earn.spendPerPointBlock || 10;
  const pointsToEarn = Math.max(0, Math.floor((total / spb) * (membership.tier.pointsMultiplier || 1) * plan.orderBenefits().pointsMultiplier)); // Signature bonus included

  /* ---- payment label + masked instrument (shown in the summary and saved with the order) ---- */
  const methodLabel = creditsCoverAll ? 'CATTERFLY Credits' : creditsUsed > 0 ? `${method} + CATTERFLY Credits` : method;
  const instrument = useMemo(() => {
    if (creditsCoverAll) return undefined;
    if (method === 'UPI') { const u = upi.find((v) => v.id === upiId); return u ? maskVpa(u.vpa) : undefined; }
    if (method === 'Credit / Debit Card') { const c = cards.find((v) => v.id === cardId); return c ? cardLabel(c) : undefined; }
    if (method === 'Wallets') return cfg.wallets.providers.find((p) => p.id === walletId)?.name ?? walletId ?? undefined;
    return undefined;
  }, [creditsCoverAll, method, upi, upiId, cards, cardId, cfg, walletId]);

  /* ---- the fixed copy of the measurements the customer confirmed (saved with the order; later profile edits can't change it) ---- */
  const measurementSnapshot: OrderMeasurementSnapshot | undefined = useMemo(
    () =>
      !materialOnly && orderGarment && selectedProfile && isMeasurementConfirmed
        ? {
            garment: orderGarment,
            profileId: selectedProfile.id,
            profileName: selectedProfile.name,
            source: selectedProfile.source ?? 'self',
            version: selectedProfile.version ?? 1,
            customerId: selectedProfile.customerId,
            recordedBy: selectedProfile.representativeName ?? selectedProfile.representativeId,
            measuredAt: selectedProfile.submittedAt ?? selectedProfile.updatedOn,
            confirmedAt: measurementConfirmedAt ?? new Date().toISOString(),
            values: { ...(confirmedMeasurementValues ?? selectedProfile.values) },
          }
        : undefined,
    [materialOnly, orderGarment, selectedProfile, isMeasurementConfirmed, measurementConfirmedAt, confirmedMeasurementValues],
  );

  /* ---- ONE consolidated order summary (what the card shows AND what is saved on the order) ---- */
  const planBenefits = plan.orderBenefits();
  const summary = useMemo(() => {
    if (!selectedDesign || !s) return null;
    // unified cart: use the references frozen on THIS cart item (the live Design Studio state may belong to another item being customised)
    const studioSnap = materialOnly ? undefined : (selectedDesign.designStudio ?? studio.snapshot());
    return buildCheckoutSummary({
      customerId: user.customerId,
      cartId,
      fromCart: items.some((i) => i.design.id === selectedDesign.id),
      design: selectedDesign,
      quantity,
      materialOnly,
      garmentTitle: orderGarment ? garmentInfo[orderGarment].title : undefined,
      profile: selectedProfile,
      snapshot: measurementSnapshot,
      bookings,
      studio: studioSnap,
      money: {
        amount: s.amount,
        tailoring: s.stitching,
        delivery: s.delivery,
        repVisitCharge: s.repVisit ? s.repVisitCharge : 0,
        taxIncluded: s.taxIncluded,
        discountApplied: s.discount,
        total: s.total,
        couponCode: promoBenefit?.eligible ? appliedCode ?? undefined : undefined,
        couponSaved: promoSaved,
        voucherCode: mp.voucher?.code,
        voucherSaved,
        memberPercent: mp.memberPercent,
        memberSaved,
        creditsUsed,
        payable,
      },
      membership: {
        tier: mp.tierName,
        freeDelivery: mp.freeDelivery || promoFreeShip,
        plan: planBenefits.plan,
        pointsMultiplier: planBenefits.pointsMultiplier,
        priorityTailoring: planBenefits.priorityTailoring,
        priorityRepresentative: planBenefits.priorityRepresentative,
        pointsToEarn,
      },
      address: deliveryAddress,
      addressLine: deliveryAddress ? addressLine(deliveryAddress) : undefined,
      payment: { method: methodLabel, instrument, status: 'pending' },
    });
  }, [selectedDesign, s, materialOnly, studio, user.customerId, cartId, items, quantity, orderGarment, selectedProfile, measurementSnapshot, bookings, promoSaved, appliedCode, mp, voucherSaved, memberSaved, creditsUsed, payable, promoFreeShip, planBenefits, pointsToEarn, deliveryAddress, methodLabel, instrument]);

  const issues = useMemo(() => (summary ? validateCheckoutSummary(summary, { userCustomerId: user.customerId, materialOnly, needsMeasurement: !!orderGarment }) : []), [summary, user.customerId, materialOnly, orderGarment]);
  const blocked = !summary || issues.some((i) => i.blocking);

  const toggleOffer = (code: string) => {
    setPromoMsg('');
    if (appliedCode === code) clearCode();
    else applyCode(code);
  };
  const toggleVoucher = (id: string, code: string) => {
    setPromoMsg('');
    if (mp.voucher?.id === id) mp.clearVoucher();
    else mp.applyVoucher(code);
  };

  const tryApply = () => {
    // CFR-… = a reward voucher redeemed in Membership; anything else is a normal promo code
    if (isVoucherCode(promo)) {
      setPromoMsg(mp.applyVoucher(promo).message);
      return;
    }
    const b = offerBenefit(promo, baseAmount, category);
    if (!b.eligible) {
      setPromoMsg(b.lockedBy === 'min' ? `${L.mInvalidMin} ${rupee(b.shortBy)}.` : b.lockedBy === 'category' ? L.mInvalidCat : L.mInvalid);
      return;
    }
    setPromoMsg(applyCode(promo).message);
  };

  const pay = async () => {
    if (!selectedDesign || !s || !summary || blocked || confirming.current) return;
    confirming.current = true;
    setPayError('');
    // Last line of defence: re-check live stock for the chosen material before any payment starts.
    if (!(await ensureInStock(selectedDesign.materialId))) {
      confirming.current = false;
      return;
    }
    payNow(payable, async () => {
      // 1) VERIFY the payment with your server / gateway. No verified payment -> no order.
      setVerifying(true);
      const v = await verifyPayment({ amount: payable, method: methodLabel, customerId: user.customerId, cartId, idempotencyKey: payKey.current });
      setVerifying(false);
      if (!v.verified) {
        confirming.current = false;
        setPayError(v.message ?? 'We could not verify your payment. Please try again.');
        return;
      }
      // 2) create the confirmed order
      // Payment went through -> create the order (already marked paid) and show the confirmation screen straight away.
      // NOTE: `creditsUsed` (₹ taken from CATTERFLY Credits) must be debited on your payments backend for this order.
      const paidOn = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
      const order = placeOrder({
        // NEW: the server's Order ID (if it sent one) and the verified payment reference — placeOrder links them to everything below
        orderId: v.orderId,
        verification: { reference: v.reference, mode: v.mode },
        designName: selectedDesign.name,
        category: selectedDesign.category,
        amount: total,
        expectedDelivery: '',
        paymentStatus: 'paid',
        // Immutable order-time snapshot: later edits to the saved profile cannot change this order.
        ...(measurementSnapshot ? { measurementSnapshot } : {}),
        materialOnly,
        // the delivery address is saved for every order (frozen at order time)
        ...(deliveryAddress ? { deliveryAddress: { label: deliveryAddress.label, line: addressLine(deliveryAddress), city: deliveryAddress.city, pincode: deliveryAddress.pincode, instructions: deliveryAddress.instructions } } : {}),
        // custom designs keep their choices (pattern, neckline, sleeve, pant ...) so the tailor sees exactly what was ordered
        isCustom: selectedDesign.isCustom,
        details: [
          ...(selectedDesign.customDetails?.map(({ label, value }) => ({ label, value })) ?? []),
          ...(deliveryAddress ? [{ label: 'Delivery address', value: addressLine(deliveryAddress) }] : []),
          ...(selectedProfile && !materialOnly ? [
            { label: 'Confirmed measurement profile', value: selectedProfile.name },
            { label: 'Garment category', value: orderGarment ? garmentInfo[orderGarment].title : '' },
            { label: 'Measurement source', value: sourceLabel(selectedProfile.source) },
            { label: 'Measurement version', value: `v${selectedProfile.version ?? 1}` },
            { label: 'Last updated', value: selectedProfile.submittedAt ? new Date(selectedProfile.submittedAt).toLocaleString('en-IN') : selectedProfile.updatedOn },
            ...Object.entries(confirmedMeasurementValues ?? selectedProfile.values).map(([key, value]) => ({ label: fieldsByGarment[orderGarment!]?.find((field) => field.key === key)?.shortLabel ?? key, value: `${value} in` })),
          ] : []),
        ],
        // Design Studio choices (catalogue designs / uploaded references) are saved against this order; uploads go to CATTERFLY for review.
        ...(!materialOnly && (selectedDesign.designStudio ?? studio.snapshot()) ? { designStudio: selectedDesign.designStudio ?? studio.snapshot() } : {}),
        paymentMethod: methodLabel,
        paidOn,
        // NEW: the one consolidated order summary, frozen as paid
        checkoutSummary: { ...summary, createdAt: new Date().toISOString(), payment: { ...summary.payment, status: 'paid', paidAt: new Date().toISOString() } },
      });
      mp.consumeVoucher(); // a used reward voucher can't be used again
      removeFromCart(selectedDesign.id); // only the item that was paid for, other cart items stay
      clearCart();
      studio.reset(); // Design Studio choices now belong to the order
      navigate(`/payment-success/${order.id}`, { replace: true });
    });
  };

  /* ---- refunds / history: shown only where they apply ---- */
  const openRefunds = cfg.refunds.enabled ? refunds.filter((r) => r.status === 'initiated' || r.status === 'processing' || r.status === 'failed').slice(0, 2) : [];
  const showRefunds = cfg.refunds.enabled && refunds.length > 0;
  const lastTxn = cfg.history.enabled ? transactions[0] : undefined;

  const providerName = (id: string) => cfg.wallets.providers.find((p) => p.id === id)?.name ?? id;
  const unlinked = cfg.wallets.providers.filter((p) => p.enabled && !wallets.some((w) => w.providerId === p.id));

  return (
    <Page
      title={t('checkoutTitle')}
      contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 8 }}
      bottom={
        <View style={{ gap: 8 }}>
          {totalSaved > 0 && (
            <Txt style={{ textAlign: 'center', fontSize: 12.5, fontWeight: '600', color: C.emerald }}>
              {L.youSave} {rupee(totalSaved)}
            </Txt>
          )}
          {payError ? (
            <View style={{ borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, backgroundColor: '#fef2f2' }}>
              <Txt style={{ fontSize: 12, fontWeight: '600', color: '#b91c1c', textAlign: 'center' }}>{payError}</Txt>
            </View>
          ) : null}
          <Button fullWidth disabled={blocked || processing || verifying} onPress={pay}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Lock size={14} color={C.royalDark} />
              {processing || verifying ? (
                <Txt style={{ fontWeight: '600', fontSize: 15 }}>{x('processing')}</Txt>
              ) : (
                <>
                  {discountSaved > 0 && <Txt style={{ fontSize: 13, color: ink(0.5), textDecorationLine: 'line-through' }}>{rupee(beforeOffers)}</Txt>}
                  <Txt style={{ fontWeight: '600', fontSize: 15 }}>{`${x('pay')} ${rupee(payable)}`}</Txt>
                </>
              )}
            </View>
          </Button>
        </View>
      }
    >
      {/* ================= Delivery address (every order) ================= */}
      <DeliveryAddressPicker selectedId={deliveryAddressId} onSelect={setDeliveryAddressId} materialOnly={materialOnly} />

      {/* ================= Payment methods (with the customer's saved options) ================= */}
      <Txt style={{ fontSize: 12, color: ink(0.5), marginBottom: 8 }}>{t('checkoutPaymentMethods')}</Txt>

      {creditsOn && (
        <View style={{ borderRadius: 12, borderWidth: 1, borderColor: useCredits ? C.gold : roy(0.1), backgroundColor: useCredits ? gld(0.1) : '#fff', padding: 14, marginBottom: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Coins size={17} color={C.royal} />
            <View style={{ flex: 1 }}>
              <Txt style={{ fontSize: 14 }}>{L.useCredits}</Txt>
              <Txt style={{ fontSize: 11.5, color: ink(0.5), marginTop: 1 }}>
                {fmt(credits.balance, credits.currency || cfg.credits.currency)} {L.creditsAvail}
                {useCredits && creditsUsed > 0 ? ` · ${L.creditsApplied} ${rupee(creditsUsed)}` : ''}
              </Txt>
            </View>
            <Toggle checked={useCredits} onChange={() => setUseCredits((v) => !v)} label={L.useCredits} />
          </View>
          {creditsCoverAll && <Txt style={{ fontSize: 11.5, color: C.emerald, fontWeight: '600', marginTop: 8 }}>{L.creditsAll}</Txt>}
        </View>
      )}

      <View style={{ gap: 8, opacity: creditsCoverAll ? 0.45 : 1 }} pointerEvents={creditsCoverAll ? 'none' : 'auto'}>
        {available.map(({ key, icon: Icon, labelKey }) => {
          const active = method === key;
          return (
            <View key={key} style={{ borderRadius: 12, borderWidth: 1, backgroundColor: active ? gld(0.1) : '#fff', borderColor: active ? C.gold : roy(0.1) }}>
              <Pressable onPress={() => setMethod(key)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 14 }}>
                <Icon size={17} color={C.royal} />
                <Txt style={{ fontSize: 14, flex: 1 }}>{t(labelKey)}</Txt>
                {active && <Check size={15} color={C.goldDark} />}
              </Pressable>

              {active && (
                <View style={{ paddingHorizontal: 16, paddingBottom: 6, borderTopWidth: 1, borderTopColor: gld(0.25) }}>
                  {key === 'UPI' && (
                    <>
                      {upi.length > 0 ? (
                        <>
                          <Txt style={{ fontSize: 11, color: ink(0.5), marginTop: 10 }}>{L.savedUpi}</Txt>
                          {upi.map((u) => (
                            <Choice key={u.id} on={upiId === u.id} onPress={() => setUpiId(u.id)} title={maskVpa(u.vpa)} right={u.isDefault ? 'Default' : undefined} />
                          ))}
                        </>
                      ) : (
                        <Txt style={{ fontSize: 12, color: ink(0.55), marginTop: 10, lineHeight: 18 }}>{L.upiHint}</Txt>
                      )}
                      {upi.length < cfg.upi.maxSaved && <LinkRow label={L.addUpi} onPress={() => navigate('/payments/upi')} />}
                    </>
                  )}

                  {key === 'Credit / Debit Card' && (
                    <>
                      {cards.length > 0 ? (
                        <>
                          <Txt style={{ fontSize: 11, color: ink(0.5), marginTop: 10 }}>{L.savedCards}</Txt>
                          {cards.map((c) => {
                            const exp = isCardExpired(c);
                            return (
                              <Choice
                                key={c.id}
                                on={cardId === c.id}
                                disabled={exp}
                                onPress={() => setCardId(c.id)}
                                title={cardLabel(c)}
                                sub={`${String(c.expMonth).padStart(2, '0')}/${String(c.expYear).slice(-2)}${c.isDefault ? ' · Default' : ''}`}
                                right={exp ? L.expired : undefined}
                              />
                            );
                          })}
                        </>
                      ) : (
                        <Txt style={{ fontSize: 12, color: ink(0.55), marginTop: 10, lineHeight: 18 }}>{L.cardHint}</Txt>
                      )}
                      {cards.length < cfg.cards.maxSaved && <LinkRow label={L.addCard} onPress={() => navigate('/payments/cards')} />}
                    </>
                  )}

                  {key === 'Net Banking' && <Txt style={{ fontSize: 12, color: ink(0.55), marginVertical: 10, lineHeight: 18 }}>{L.bankHint}</Txt>}

                  {key === 'Wallets' && (
                    <>
                      {wallets.length > 0 ? (
                        <>
                          <Txt style={{ fontSize: 11, color: ink(0.5), marginTop: 10 }}>{L.walletsLinked}</Txt>
                          {wallets.map((w) => (
                            <Choice
                              key={w.providerId}
                              on={walletId === w.providerId}
                              onPress={() => setWalletId(w.providerId)}
                              title={providerName(w.providerId)}
                              sub={w.linkedAs}
                              right={w.balance !== undefined ? `${L.balance} ${fmt(w.balance, w.currency)}` : undefined}
                            />
                          ))}
                        </>
                      ) : (
                        <Txt style={{ fontSize: 12, color: ink(0.55), marginTop: 10, lineHeight: 18 }}>{L.walletHint}</Txt>
                      )}
                      {unlinked.length > 0 && <LinkRow label={`${L.link} ${unlinked.map((p) => p.name).slice(0, 2).join(' / ')}`} onPress={() => navigate('/payments/wallets')} />}
                    </>
                  )}
                </View>
              )}
            </View>
          );
        })}
      </View>

      {/* ================= Confirm garment measurement profile ================= */}
      {!materialOnly && orderGarment && (
        <View style={{ marginTop: 22, borderRadius: 16, borderWidth: 1, borderColor: gld(0.35), backgroundColor: '#fff', padding: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
            <Txt style={{ fontSize: 13, fontWeight: '700', color: C.royalDark }}>Confirm measurement profile</Txt>
            <Chip text={garmentInfo[orderGarment].title} tone="gold" />
          </View>
          <Txt style={{ fontSize: 11.5, color: ink(0.5), lineHeight: 17, marginBottom: 8 }}>Choose the {garmentInfo[orderGarment].title} measurements the tailor should use for this order.</Txt>
          {orderProfiles.length > 0 ? (
            <View style={{ gap: 4 }}>
              {orderProfiles.map((profile) => (
                <Choice key={profile.id} on={(selectedMeasurementId ?? orderProfiles[0]?.id) === profile.id} onPress={() => { setSelectedMeasurementId(profile.id); setMeasurementConfirmedId(null); setMeasurementConfirmedAt(null); setConfirmedMeasurementValues(null); }} title={profile.name} sub={`${sourceLabel(profile.source)} · v${profile.version ?? 1} · ${profile.submittedAt ? new Date(profile.submittedAt).toLocaleString('en-IN') : profile.updatedOn}`} />
              ))}
              {selectedProfile && (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                  {fieldsByGarment[orderGarment].map((field) => (
                    <View key={field.key} style={{ borderRadius: 8, backgroundColor: 'rgba(253,246,236,0.9)', paddingHorizontal: 8, paddingVertical: 5 }}>
                      <Txt style={{ fontSize: 9.5, color: ink(0.48) }}>{field.shortLabel}</Txt>
                      <Txt style={{ fontSize: 11, fontWeight: '700', color: C.royalDark }}>{selectedProfile.values[field.key] > 0 ? selectedProfile.values[field.key] : '—'} {field.unit}</Txt>
                    </View>
                  ))}
                </View>
              )}
              {selectedProfile && (
                <Pressable
                  onPress={() => { setMeasurementConfirmedId(selectedProfile.id); setMeasurementConfirmedAt(new Date().toISOString()); setConfirmedMeasurementValues({ ...selectedProfile.values }); bindProfile(selectedProfile); }}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: isMeasurementConfirmed }}
                  style={{ marginTop: 12, padding: 11, borderRadius: 11, borderWidth: 1, borderColor: isMeasurementConfirmed ? C.emerald : roy(0.2), backgroundColor: isMeasurementConfirmed ? '#ecfdf5' : '#fff', flexDirection: 'row', alignItems: 'center', gap: 9 }}
                >
                  <View style={{ width: 19, height: 19, borderRadius: 5, borderWidth: 1.5, borderColor: isMeasurementConfirmed ? C.emerald : roy(0.35), backgroundColor: isMeasurementConfirmed ? C.emerald : '#fff', alignItems: 'center', justifyContent: 'center' }}>
                    {isMeasurementConfirmed ? <Check size={13} color="#fff" /> : null}
                  </View>
                  <Txt style={{ flex: 1, fontSize: 11.5, fontWeight: '700', color: isMeasurementConfirmed ? C.emerald : C.royalDark }}>I have reviewed and confirm these measurements for this order</Txt>
                </Pressable>
              )}
              <Txt style={{ fontSize: 10.5, color: isMeasurementConfirmed ? C.emerald : C.goldDark, fontWeight: '600', marginTop: 7 }}>{isMeasurementConfirmed ? 'Confirmed. A fixed copy will be saved with this order.' : 'Please review the values and confirm them before payment.'}</Txt>
              <Button variant="outline" fullWidth onPress={() => navigate('/book-measurement')} style={{ marginTop: 8 }}>Request a fresh Representative measurement</Button>
            </View>
          ) : (
            <View style={{ gap: 8 }}>
              <Txt style={{ fontSize: 12, color: ink(0.55) }}>No {garmentInfo[orderGarment].title.toLowerCase()} measurement profile is saved yet.</Txt>
              <Button variant="outline" fullWidth onPress={() => navigate('/saved-measurements')}>Add or view garment measurements</Button>
              <Button variant="outline" fullWidth onPress={() => navigate('/book-measurement')}>Request a fresh Representative measurement</Button>
            </View>
          )}
        </View>
      )}

      {/* ================= Offers & Rewards ================= */}
      <View style={{ marginTop: 24 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <Txt style={{ fontSize: 12, color: ink(0.5) }}>{L.offersRewards}</Txt>
          {discountSaved > 0 ? <Chip text={`${L.youSave} ${rupee(discountSaved)}`} /> : <Txt style={{ fontSize: 11, color: ink(0.4) }}>{L.tapToApply}</Txt>}
        </View>

        {/* member level — applied automatically */}
        {(mp.memberPercent > 0 || membership.tierIdx >= 1) && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 12, backgroundColor: gld(0.12), padding: 12, marginBottom: 8 }}>
            <Gift size={16} color={C.goldDark} />
            <View style={{ flex: 1 }}>
              {mp.memberPercent > 0 && <Txt style={{ fontSize: 12.5, fontWeight: '600', color: C.goldDark }}>{mp.tierName} {L.member}: {mp.memberPercent}% {L.memberOff}</Txt>}
              {membership.tierIdx >= 1 && <Txt style={{ fontSize: 11.5, color: ink(0.6), marginTop: mp.memberPercent > 0 ? 2 : 0 }}>{L.memberShip}</Txt>}
            </View>
          </View>
        )}

        <View style={{ gap: 8 }}>
          {offerRows.map(({ offer, b, best }) => {
            const on = appliedCode === offer.code && b.eligible;
            const locked = !b.eligible;
            const hoursLeft = offer.expiresAt ? Math.max(1, Math.ceil((offer.expiresAt - now) / 3600000)) : 0;
            return (
              <Pressable
                key={offer.id}
                disabled={locked}
                onPress={() => toggleOffer(offer.code)}
                accessibilityRole="button"
                accessibilityState={{ selected: on, disabled: locked }}
                style={{ borderRadius: 12, borderWidth: 1, padding: 14, backgroundColor: on ? '#ecfdf5' : '#fff', borderColor: on ? C.emerald : roy(0.1), opacity: locked ? 0.6 : 1 }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Tag size={16} color={on ? C.emerald : C.goldDark} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <Txt style={{ fontSize: 13.5, fontWeight: '600' }}>{offer.title}</Txt>
                      {best && !on && <Chip text={L.best} tone="gold" />}
                    </View>
                    <Txt style={{ fontSize: 11.5, color: ink(0.5), marginTop: 2 }}>
                      {offer.description} · {offer.code}
                      {hoursLeft ? ` · ${L.endsIn} ${hoursLeft}${L.hours}` : ''}
                    </Txt>
                  </View>
                  {on ? (
                    <View style={{ alignItems: 'flex-end', gap: 2 }}>
                      <Chip text={L.applied} />
                      <Txt style={{ fontSize: 11, color: ink(0.5), textDecorationLine: 'underline' }}>{L.remove}</Txt>
                    </View>
                  ) : b.eligible ? (
                    <View style={{ alignItems: 'flex-end', gap: 4 }}>
                      {b.saving > 0 ? <Chip text={`${L.save} ${rupee(b.saving)}`} /> : <Chip text={L.freeDelivery} />}
                      <Txt style={{ fontSize: 12, fontWeight: '700', color: C.blush }}>{L.apply}</Txt>
                    </View>
                  ) : null}
                </View>
                {locked && (
                  <Txt style={{ fontSize: 11.5, color: C.goldDark, fontWeight: '600', marginTop: 8 }}>
                    {b.lockedBy === 'min' ? `${L.addMore} ${rupee(b.shortBy)} ${L.toUnlock}` : L.notForGarment}
                  </Txt>
                )}
              </Pressable>
            );
          })}
        </View>

        {/* reward vouchers the customer redeemed in Membership */}
        {vouchers.length > 0 && (
          <View style={{ marginTop: 14 }}>
            <Txt style={{ fontSize: 12, color: ink(0.5), marginBottom: 8 }}>{L.vouchers}</Txt>
            <View style={{ gap: 8 }}>
              {vouchers.map((v) => {
                const on = mp.voucher?.id === v.id;
                return (
                  <Pressable
                    key={v.id}
                    onPress={() => toggleVoucher(v.id, v.code)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 12, borderWidth: 1, borderStyle: 'dashed', padding: 14, backgroundColor: on ? '#ecfdf5' : '#fff', borderColor: on ? C.emerald : gld(0.7) }}
                  >
                    <Gift size={16} color={on ? C.emerald : C.goldDark} />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Txt style={{ fontSize: 13.5, fontWeight: '600' }}>{v.title}</Txt>
                      <Txt style={{ fontSize: 11.5, color: ink(0.5), marginTop: 2 }}>{v.code} · {L.validTill} {fmtDate(v.validUntil)}</Txt>
                    </View>
                    {on ? <Chip text={L.applied} /> : v.kind === 'discount' && v.valueRupees ? <Chip text={`${L.save} ${rupee(v.valueRupees)}`} /> : <Chip text={L.freeDelivery} />}
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {pointsToEarn > 0 && (
          <Txt style={{ fontSize: 12, color: C.goldDark, fontWeight: '600', marginTop: 12 }}>
            {L.earn} {pointsToEarn} {L.points}
          </Txt>
        )}
      </View>

      {/* ================= Promo code ================= */}
      <View style={{ marginTop: 24 }}>
        <Txt style={{ fontSize: 12, color: ink(0.5), marginBottom: 8 }}>{t('checkoutPromoCode')}</Txt>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 12, borderWidth: 1, borderColor: roy(0.1), paddingHorizontal: 12, paddingVertical: 10, backgroundColor: '#fff' }}>
            <Tag size={14} color={C.goldDark} />
            <Field
              value={promo}
              onChangeText={(v) => setPromo(v.toUpperCase())}
              placeholder={t('checkoutEnterCode')}
              boxStyle={undefined}
              style={{ flex: 1, borderWidth: 0, padding: 0 }}
            />
          </View>
          <Button variant="outline" onPress={tryApply}>{t('offersApply')}</Button>
        </View>
        {promoMsg ? <Txt style={{ fontSize: 11, color: ink(0.5), marginTop: 6 }}>{promoMsg}</Txt> : null}
      </View>

      {/* ================= ONE consolidated order summary ================= */}
      {summary && (
        <View style={{ marginTop: 24 }}>
          <CheckoutSummaryCard summary={summary} issues={issues} />
        </View>
      )}

      {/* ================= Refund Details & Payment History (only where they apply) ================= */}
      {(showRefunds || lastTxn) && (
        <View style={{ marginTop: 24, gap: 10 }}>
          {showRefunds && (
            <View style={{ borderRadius: 12, borderWidth: 1, borderColor: roy(0.1), backgroundColor: '#fff', padding: 14 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: openRefunds.length ? 8 : 0 }}>
                <RotateCcw size={15} color={C.goldDark} />
                <Txt style={{ fontSize: 13.5, fontWeight: '600', flex: 1 }}>{L.refunds}</Txt>
              </View>
              {openRefunds.map((r) => (
                <View key={r.id} style={{ paddingVertical: 6, gap: 4 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <Txt style={{ fontSize: 13, fontWeight: '600' }}>{fmt(r.amount, r.currency)}</Txt>
                    <RefundPill status={r.status} />
                  </View>
                  <Txt style={{ fontSize: 11.5, color: ink(0.55) }}>
                    {L.refundTo} {r.destination}
                    {r.expectedBy && r.status !== 'failed' ? ` · ${L.expectedBy} ${fmtDate(r.expectedBy)}` : ''}
                  </Txt>
                </View>
              ))}
              <Pressable onPress={() => navigate('/payments/refunds')} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingTop: 8 }}>
                <Txt style={{ fontSize: 12.5, fontWeight: '600', color: C.goldDark }}>{L.viewRefunds}</Txt>
                <ChevronRight size={14} color={C.goldDark} />
              </Pressable>
            </View>
          )}

          {lastTxn && (
            <Pressable
              onPress={() => navigate('/payments/history')}
              accessibilityRole="button"
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 12, borderWidth: 1, borderColor: roy(0.1), backgroundColor: '#fff', padding: 14 }}
            >
              <Receipt size={15} color={C.goldDark} />
              <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                <Txt style={{ fontSize: 13.5, fontWeight: '600' }}>{L.viewHistory}</Txt>
                <Txt numberOfLines={1} style={{ fontSize: 11.5, color: ink(0.55) }}>
                  {L.recent}: {lastTxn.description} · {fmt(lastTxn.amount, lastTxn.currency)}
                </Txt>
                <StatusPill status={lastTxn.status} />
              </View>
              <ChevronRight size={15} color={roy(0.25)} />
            </Pressable>
          )}
        </View>
      )}
    </Page>
  );
}