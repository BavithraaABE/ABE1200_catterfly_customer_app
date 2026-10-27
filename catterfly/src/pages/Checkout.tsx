// LOCATION: src/pages/Checkout.tsx   (REPLACE the existing file)
import React, { useState } from 'react';
import { Check, CreditCard, Landmark, Lock, Smartphone, Tag, Wallet } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { Page } from '../components/layout';
import { usePayment, type PaymentMethod } from '../contexts/PaymentContext';
import { useOffers } from '../contexts/OffersContext';
import { useCart } from '../contexts/CartContext';
import { useOrders } from '../contexts/OrderContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useMaterials } from '../contexts/MaterialContext';
import { useNavigate } from '../nav/router';
import { rupee, useOrderSummary, useSummaryText } from '../lib/orderSummary';
import { C, gld, ink, roy } from '../theme';
import { Button, Field, Txt } from '../ui';

const methods: { key: PaymentMethod; icon: typeof Smartphone; labelKey: 'methodUpi' | 'methodCard' | 'methodNetBanking' | 'methodWallets' }[] = [
  { key: 'UPI', icon: Smartphone, labelKey: 'methodUpi' },
  { key: 'Credit / Debit Card', icon: CreditCard, labelKey: 'methodCard' },
  { key: 'Net Banking', icon: Landmark, labelKey: 'methodNetBanking' },
  { key: 'Wallets', icon: Wallet, labelKey: 'methodWallets' },
];

function Line({ label, value, tone, bold }: { label: string; value: string; tone?: 'ok' | 'muted'; bold?: boolean }) {
  const color = tone === 'ok' ? C.emerald : tone === 'muted' ? ink(0.45) : bold ? ink(1) : ink(0.6);
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <Txt style={{ fontSize: 14, color, fontWeight: bold ? '700' : '400' }}>{label}</Txt>
      <Txt style={{ fontSize: 14, color, fontWeight: bold ? '700' : '400' }}>{value}</Txt>
    </View>
  );
}

export default function Checkout() {
  const navigate = useNavigate();
  const { method, setMethod, payNow, processing } = usePayment();
  const { appliedCode, applyCode } = useOffers();
  const { selectedDesign, items, clearCart, removeFromCart } = useCart();
  const { placeOrder } = useOrders();
  const { t } = useLanguage();
  const { ensureInStock } = useMaterials();
  const x = useSummaryText();
  const [promo, setPromo] = useState('');
  const [promoMsg, setPromoMsg] = useState('');

  // Quantity comes from the cart line (1 for "Order Now" straight from a design).
  const quantity = items.find((i) => i.design.id === selectedDesign?.id)?.quantity ?? 1;
  const s = useOrderSummary(selectedDesign, quantity, appliedCode ? 0.1 : 0);
  const total = s?.total ?? 0;

  const tryApply = () => setPromoMsg(applyCode(promo).message);

  const pay = async () => {
    if (!selectedDesign || !s) return;
    // Last line of defence: re-check live stock for the chosen material before any payment starts.
    if (!(await ensureInStock(selectedDesign.materialId))) return;
    payNow(total, () => {
      // Payment went through -> create the order (already marked paid) and show the confirmation screen straight away.
      const order = placeOrder({
        designName: selectedDesign.name,
        category: selectedDesign.category,
        amount: total,
        expectedDelivery: '',
        paymentStatus: 'paid',
        paymentMethod: method,
        paidOn: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      });
      removeFromCart(selectedDesign.id); // only the item that was paid for, other cart items stay
      clearCart();
      navigate(`/payment-success/${order.id}`, { replace: true });
    });
  };

  return (
    <Page
      title={t('checkoutTitle')}
      contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 8 }}
      bottom={
        <Button fullWidth disabled={!selectedDesign || processing} onPress={pay}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Lock size={14} color={C.royalDark} />
            <Txt style={{ fontWeight: '600', fontSize: 15 }}>{processing ? x('processing') : `${x('pay')} ${rupee(total)}`}</Txt>
          </View>
        </Button>
      }
    >
      <Txt style={{ fontSize: 12, color: ink(0.5), marginBottom: 8 }}>{t('checkoutPaymentMethods')}</Txt>
      <View style={{ gap: 8 }}>
        {methods.map(({ key, icon: Icon, labelKey }) => {
          const active = method === key;
          return (
            <Pressable
              key={key}
              onPress={() => setMethod(key)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 12, borderWidth: 1, paddingHorizontal: 16, paddingVertical: 14, backgroundColor: active ? gld(0.1) : '#fff', borderColor: active ? C.gold : roy(0.1) }}
            >
              <Icon size={17} color={C.royal} />
              <Txt style={{ fontSize: 14, flex: 1 }}>{t(labelKey)}</Txt>
              {active && <Check size={15} color={C.goldDark} />}
            </Pressable>
          );
        })}
      </View>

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

      {s && (
        <View style={{ marginTop: 24, gap: 8 }}>
          <Txt style={{ fontSize: 12, color: ink(0.5), marginBottom: 2 }}>{x('breakdown')}</Txt>
          <Line label={x('orderAmount') + (s.quantity > 1 ? ` (×${s.quantity})` : '')} value={rupee(s.amount)} />
          <Line label={x('stitching')} value={s.stitching > 0 ? rupee(s.stitching) : x('included')} tone={s.stitching > 0 ? undefined : 'muted'} />
          <Line label={x('material')} value={x('included')} tone="muted" />
          <Line label={x('delivery')} value={s.delivery > 0 ? rupee(s.delivery) : x('free')} tone={s.delivery > 0 ? undefined : 'ok'} />
          {s.repVisit && s.repVisitCharge > 0 && <Line label={x('repVisit')} value={rupee(s.repVisitCharge)} />}
          <Line label={x('taxes')} value={`${x('inclTax')} ${rupee(s.taxIncluded)}`} tone="muted" />
          <Line label={x('discount')} value={s.discount > 0 ? `-${rupee(s.discount)}` : rupee(0)} tone={s.discount > 0 ? 'ok' : 'muted'} />
          <View style={{ paddingTop: 10, marginTop: 2, borderTopWidth: 1, borderTopColor: roy(0.1) }}>
            <Line label={x('total')} value={rupee(s.total)} bold />
          </View>
        </View>
      )}
    </Page>
  );
}