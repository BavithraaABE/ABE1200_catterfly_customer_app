// LOCATION: src/pages/OrderSummaryPage.tsx   (NEW file)
// Opened from the Cart: long-press a design -> "View order summary".
import React from 'react';
import { View } from 'react-native';
import { Page } from '../components/layout';
import { OrderSummaryCard } from '../components/OrderSummaryCard';
import { useCart } from '../contexts/CartContext';
import { useNavigate, useParams } from '../nav/router';
import { rupee, useOrderSummary, useSummaryText } from '../lib/orderSummary';
import { ink } from '../theme';
import { Button, Txt } from '../ui';

export default function OrderSummaryPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { items, selectDesign } = useCart();
  const x = useSummaryText();
  const item = items.find((i) => i.design.id === id);
  const s = useOrderSummary(item?.design, item?.quantity ?? 1);

  if (!item || !s) {
    return (
      <Page title={x('summaryTitle')} contentStyle={{ paddingHorizontal: 20, paddingTop: 40, alignItems: 'center' }}>
        <Txt style={{ fontSize: 14, color: ink(0.5), textAlign: 'center' }}>{x('noItem')}</Txt>
        <Button style={{ marginTop: 16 }} onPress={() => navigate('/cart', { replace: true })}>{x('backToCart')}</Button>
      </Page>
    );
  }

  // Measurement already done -> straight to payment. Otherwise run the normal measurement flow first.
  const proceed = () => {
    selectDesign(item.design);
    navigate(s.measurementKind === 'pending' ? '/serviceability' : '/checkout');
  };

  return (
    <Page
      title={x('summaryTitle')}
      contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24 }}
      bottom={<Button fullWidth onPress={proceed}>{`${x('proceed')} · ${rupee(s.total)}`}</Button>}
    >
      <View>
        <Txt numberOfLines={2} style={{ fontSize: 15, fontWeight: '700', marginBottom: 10 }}>{s.designName}</Txt>
        <OrderSummaryCard s={s} />
      </View>
    </Page>
  );
}