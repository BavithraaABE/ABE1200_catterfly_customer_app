// LOCATION: src/pages/PaymentSuccess.tsx   (NEW file)
import React from 'react';
import { CheckCircle2 } from 'lucide-react-native';
import { View } from 'react-native';
import { Page } from '../components/layout';
import { useOrders } from '../contexts/OrderContext';
import { useNavigate, useParams } from '../nav/router';
import { rupee, useLocalize, useSummaryText } from '../lib/orderSummary';
import { C, ink, roy } from '../theme';
import { Button, Card, Txt } from '../ui';

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
      <Txt style={{ fontSize: 13, color: ink(0.55) }}>{label}</Txt>
      <Txt style={{ fontSize: 13, fontWeight: '600', flex: 1, textAlign: 'right' }}>{value}</Txt>
    </View>
  );
}

export default function PaymentSuccess() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { orders } = useOrders();
  const x = useSummaryText();
  const loc = useLocalize();
  const order = orders.find((o) => o.id === id);

  return (
    <Page
      title=""
      onBack={() => navigate('/home', { reset: true })}
      contentStyle={{ paddingHorizontal: 20, paddingTop: 24, paddingBottom: 8, alignItems: 'center' }}
      bottom={
        <View style={{ gap: 10 }}>
          <Button fullWidth onPress={() => navigate(order ? `/order-tracking/${order.id}` : '/orders', { replace: true })}>{x('trackOrder')}</Button>
          <Button fullWidth variant="outline" onPress={() => navigate('/home', { reset: true })}>{x('backHome')}</Button>
        </View>
      }
    >
      <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: 'rgba(5,150,105,0.12)', alignItems: 'center', justifyContent: 'center' }}>
        <CheckCircle2 size={56} color={C.emerald} strokeWidth={1.8} />
      </View>
      <Txt display style={{ fontSize: 24, fontWeight: '700', marginTop: 18, textAlign: 'center' }}>{x('okTitle')}</Txt>
      <Txt style={{ fontSize: 16, fontWeight: '600', color: C.emerald, marginTop: 6 }}>{x('okSub')}</Txt>
      <Txt style={{ fontSize: 13, color: ink(0.55), textAlign: 'center', marginTop: 10, lineHeight: 20, paddingHorizontal: 12 }}>{x('okNote')}</Txt>

      {order && (
        <Card style={{ alignSelf: 'stretch', marginTop: 24, gap: 10 }}>
          <Row label={x('orderId')} value={`#${order.id}`} />
          <Row label={x('design')} value={order.designName} />
          <Row label={x('amountPaid')} value={rupee(order.amount)} />
          {order.paymentMethod ? <Row label={x('paidVia')} value={loc(order.paymentMethod)} /> : null}
          {order.paidOn ? <Row label={x('paidOn')} value={order.paidOn} /> : null}
          <View style={{ height: 1, backgroundColor: roy(0.08) }} />
          <Txt onPress={() => navigate('/orders', { replace: true })} style={{ fontSize: 12, fontWeight: '700', color: C.royal, textAlign: 'center' }}>{x('viewOrders')}</Txt>
        </Card>
      )}
    </Page>
  );
}