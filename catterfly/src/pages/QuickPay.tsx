// LOCATION: src/pages/QuickPay.tsx   (REPLACE the existing file)
// CHANGE (Membership): level member discount + redeemed reward vouchers (CFR-…) are applied here too.
import React, { useState } from 'react';
import { Check, ChevronDown, CreditCard, Landmark, Lock, Smartphone, Tag, Wallet } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { Page } from '../components/layout';
import { RepFeedbackPrompt } from '../components/RepFeedbackWidgets'; // NEW (rep feedback)
import { usePayment, type PaymentMethod } from '../contexts/PaymentContext';
import { useOffers } from '../contexts/OffersContext';
import { useOrders } from '../contexts/OrderContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useNavigate, useParams } from '../nav/router';
import { isVoucherCode, useMemberPricing } from '../lib/memberPricing'; // NEW (Membership)
import { C, gld, ink, roy } from '../theme';
import { Button, Card, Field, Txt } from '../ui';

const METHODS: { key: PaymentMethod; icon: typeof Smartphone; en: string; ta: string }[] = [
  { key: 'UPI', icon: Smartphone, en: 'UPI (GPay, PhonePe, Paytm)', ta: 'UPI (GPay, PhonePe, Paytm)' },
  { key: 'Credit / Debit Card', icon: CreditCard, en: 'Credit / Debit Card', ta: 'கிரெடிட் / டெபிட் கார்டு' },
  { key: 'Net Banking', icon: Landmark, en: 'Net Banking', ta: 'நெட் பேங்கிங்' },
  { key: 'Wallets', icon: Wallet, en: 'Wallets', ta: 'வாலெட்கள்' },
];

const TEXT = {
  en: {
    title: 'Pay for your order', total: 'Amount to pay', placedBy: 'Order placed by', payWith: 'Pay with', change: 'Change',
    promo: 'Have a promo code?', apply: 'Apply', enter: 'Enter code', discount: 'Discount', pay: 'Pay', processing: 'Processing…',
    secure: 'Secure payment', notFound: 'Order not found.', home: 'Go to My Orders',
    paidTitle: 'Payment received', paidSub: 'Thank you! We will start work on your outfit right away.', track: 'Track my order', paidAlready: 'This order is already paid.',
  },
  ta: {
    title: 'உங்கள் ஆர்டருக்கு பணம் செலுத்தவும்', total: 'செலுத்த வேண்டிய தொகை', placedBy: 'ஆர்டர் செய்தவர்', payWith: 'செலுத்தும் முறை', change: 'மாற்று',
    promo: 'ப்ரோமோ குறியீடு உள்ளதா?', apply: 'பயன்படுத்து', enter: 'குறியீட்டை உள்ளிடவும்', discount: 'தள்ளுபடி', pay: 'செலுத்து', processing: 'செயலாக்கம்…',
    secure: 'பாதுகாப்பான கட்டணம்', notFound: 'ஆர்டர் கிடைக்கவில்லை.', home: 'என் ஆர்டர்களுக்கு செல்லவும்',
    paidTitle: 'கட்டணம் பெறப்பட்டது', paidSub: 'நன்றி! உங்கள் உடையை உடனே தயாரிக்கத் தொடங்குகிறோம்.', track: 'ஆர்டரை கண்காணிக்க', paidAlready: 'இந்த ஆர்டருக்கு ஏற்கனவே பணம் செலுத்தப்பட்டுள்ளது.',
  },
} as const;

/** One-screen payment for an order that is already placed (e.g. by the representative). */
export default function QuickPay() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { language } = useLanguage();
  const s = TEXT[language] ?? TEXT.en;
  const { orders, markPaid } = useOrders();
  const { method, setMethod, payNow, processing } = usePayment();
  const { appliedCode, applyCode } = useOffers();
  const mp = useMemberPricing(); // NEW (Membership)

  const [showMethods, setShowMethods] = useState(false);
  const [showPromo, setShowPromo] = useState(false);
  const [promo, setPromo] = useState('');
  const [promoMsg, setPromoMsg] = useState('');
  const [justPaid, setJustPaid] = useState(false);

  const order = orders.find((o) => o.id === id);

  if (!order) {
    return (
      <Page title={s.title} contentStyle={{ padding: 20, alignItems: 'center', paddingTop: 40 }}>
        <Txt style={{ color: ink(0.5) }}>{s.notFound}</Txt>
        <Button style={{ marginTop: 16 }} onPress={() => navigate('/orders', { replace: true })}>{s.home}</Button>
      </Page>
    );
  }

  const base = order.amount;
  // same rules as Checkout.tsx: promo 10% + level member discount, then a flat reward voucher (never below ₹0)
  const discount = Math.min(base, Math.round(base * ((appliedCode ? 0.1 : 0) + mp.memberFraction)) + mp.voucherRupees);
  const total = base - discount;
  const current = METHODS.find((m) => m.key === method) ?? METHODS[0];
  const CurrentIcon = current.icon;

  /* ---- success state (same screen, no extra navigation) ---- */
  if (justPaid || order.paymentStatus === 'paid') {
    return (
      <Page title={s.title} contentStyle={{ padding: 24, alignItems: 'center', paddingTop: 64 }}
        bottom={<Button fullWidth onPress={() => navigate(`/order-tracking/${order.id}`, { replace: true })}>{s.track}</Button>}>
        <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: C.emerald, alignItems: 'center', justifyContent: 'center' }}>
          <Check size={38} color="#fff" strokeWidth={3} />
        </View>
        <Txt display style={{ fontSize: 22, fontWeight: '600', marginTop: 20 }}>{justPaid ? s.paidTitle : s.paidAlready}</Txt>
        {justPaid && <Txt style={{ fontSize: 13, color: ink(0.55), textAlign: 'center', marginTop: 8, lineHeight: 20 }}>{s.paidSub}</Txt>}
        <Txt style={{ fontSize: 12, color: ink(0.45), marginTop: 14 }}>#{order.id} · ₹{order.amount.toLocaleString('en-IN')}</Txt>
        {/* NEW (rep feedback) */}
        <RepFeedbackPrompt order={order} style={{ alignSelf: 'stretch', marginTop: 28 }} />
      </Page>
    );
  }

  const pay = () =>
    payNow(total, () => {
      markPaid(order.id, method, total);
      mp.consumeVoucher(); // NEW
      setJustPaid(true);
    });

  return (
    <Page
      title={s.title}
      contentStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12 }}
      bottom={
        <Button fullWidth disabled={processing} onPress={pay}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Lock size={14} color={C.royalDark} />
            <Txt style={{ fontWeight: '600', fontSize: 15 }}>{processing ? s.processing : `${s.pay} ₹${total.toLocaleString('en-IN')}`}</Txt>
          </View>
        </Button>
      }
    >
      {/* 1. The only thing the customer must see: how much, for what */}
      <Card style={{ alignItems: 'center', paddingVertical: 24 }}>
        <Txt style={{ fontSize: 12, color: ink(0.5) }}>{s.total}</Txt>
        <Txt display style={{ fontSize: 40, fontWeight: '700', color: C.royal, marginTop: 4 }}>₹{total.toLocaleString('en-IN')}</Txt>
        {discount > 0 && <Txt style={{ fontSize: 12, color: C.emerald, marginTop: 2 }}>{s.discount}: -₹{discount.toLocaleString('en-IN')}</Txt>}
        <View style={{ height: 1, alignSelf: 'stretch', backgroundColor: roy(0.08), marginVertical: 16 }} />
        <Txt display style={{ fontSize: 15, fontWeight: '600', textAlign: 'center' }}>{order.designName}</Txt>
        <Txt style={{ fontSize: 11, color: ink(0.45), marginTop: 4 }}>
          #{order.id}{order.repName ? ` · ${s.placedBy} ${order.repName}` : ''}
        </Txt>
        {order.details?.map((d) => (
          <View key={d.label} style={{ flexDirection: 'row', alignSelf: 'stretch', justifyContent: 'space-between', marginTop: 8, gap: 12 }}>
            <Txt style={{ fontSize: 12, color: ink(0.5) }}>{d.label}</Txt>
            <Txt style={{ fontSize: 12, fontWeight: '500', flexShrink: 1, textAlign: 'right' }}>{d.value}</Txt>
          </View>
        ))}
      </Card>

      {/* 2. One pre-selected payment method; others hidden until "Change" */}
      <Txt style={{ fontSize: 12, color: ink(0.5), marginTop: 22, marginBottom: 8 }}>{s.payWith}</Txt>
      <Pressable
        onPress={() => setShowMethods((v) => !v)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 12, borderWidth: 1, borderColor: C.gold, backgroundColor: gld(0.1), paddingHorizontal: 16, paddingVertical: 14 }}
      >
        <CurrentIcon size={17} color={C.royal} />
        <Txt style={{ fontSize: 14, flex: 1 }}>{language === 'ta' ? current.ta : current.en}</Txt>
        <Txt style={{ fontSize: 12, color: C.goldDark, fontWeight: '600' }}>{s.change}</Txt>
        <ChevronDown size={14} color={C.goldDark} style={{ transform: [{ rotate: showMethods ? '180deg' : '0deg' }] }} />
      </Pressable>
      {showMethods && (
        <View style={{ gap: 8, marginTop: 8 }}>
          {METHODS.filter((m) => m.key !== method).map(({ key, icon: Icon, en, ta }) => (
            <Pressable
              key={key}
              onPress={() => { setMethod(key); setShowMethods(false); }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 12, borderWidth: 1, borderColor: roy(0.1), backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 14 }}
            >
              <Icon size={17} color={C.royal} />
              <Txt style={{ fontSize: 14, flex: 1 }}>{language === 'ta' ? ta : en}</Txt>
            </Pressable>
          ))}
        </View>
      )}

      {/* 3. Promo is optional → collapsed */}
      <Pressable onPress={() => setShowPromo((v) => !v)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 20 }}>
        <Tag size={13} color={C.goldDark} />
        <Txt style={{ fontSize: 12, fontWeight: '500', color: C.goldDark }}>{s.promo}</Txt>
      </Pressable>
      {showPromo && (
        <View style={{ marginTop: 10 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Field value={promo} onChangeText={(v) => setPromo(v.toUpperCase())} placeholder={s.enter} autoCapitalize="characters" />
            </View>
            <Button variant="outline" onPress={() => setPromoMsg(isVoucherCode(promo) ? mp.applyVoucher(promo).message : applyCode(promo).message)}>{s.apply}</Button>
          </View>
          {promoMsg ? <Txt style={{ fontSize: 11, color: ink(0.5), marginTop: 6 }}>{promoMsg}</Txt> : null}
        </View>
      )}

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 28 }}>
        <Lock size={11} color={ink(0.4)} />
        <Txt style={{ fontSize: 11, color: ink(0.4) }}>{s.secure}</Txt>
      </View>

      {/* NEW (rep feedback): lets the customer rate the representative before or after paying */}
      <RepFeedbackPrompt order={order} style={{ marginTop: 24 }} />
    </Page>
  );
}