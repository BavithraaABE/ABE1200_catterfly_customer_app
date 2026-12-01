// LOCATION: src/pages/payments/TransactionDetail.tsx   (NEW FILE)
// One payment: amount + currency, status, method, references, failure reason, and refund details where applicable.
import React from 'react';
import { Receipt } from 'lucide-react-native';
import { View } from 'react-native';
import { Page } from '../../components/layout';
import { Button, Card, Txt } from '../../ui';
import { EmptyState, KeyValue, RefundBlock, StatusPill, fmtDate } from '../../components/paymentParts';
import { useOrders } from '../../contexts/OrderContext';
import { usePaymentsHub } from '../../contexts/PaymentsHubContext';
import { findCurrency } from '../../lib/paymentConfig';
import { useNavigate, useParams } from '../../nav/router';
import { C, gld, ink } from '../../theme';

export default function TransactionDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { config, getTransaction, fmt, approx } = usePaymentsHub();
  const { orders } = useOrders();
  const txn = id ? getTransaction(id) : undefined;

  if (!txn) {
    return (
      <Page title="Transaction" contentStyle={{ padding: 20 }}>
        <EmptyState icon={<Receipt size={24} color={C.goldDark} />} title="Transaction not found" body="It may have been removed or is still being updated.">
          <Button onPress={() => navigate('/payments/history', { replace: true })}>Back to Payment History</Button>
        </EmptyState>
      </Page>
    );
  }

  const order = txn.orderId ? orders.find((o) => o.id === txn.orderId) : undefined;
  const awaitingPayment = txn.status === 'pending' && order?.paymentStatus === 'pending';
  const currency = findCurrency(config, txn.currency);
  const note = approx(txn.amount, txn.currency);
  const refunds = txn.refunds ?? [];

  return (
    <Page title="Transaction" contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32 }}>
      <Card style={{ alignItems: 'center', paddingVertical: 22 }}>
        <Txt display style={{ fontSize: 32, fontWeight: '600' }}>{fmt(txn.amount, txn.currency)}</Txt>
        {note ? <Txt style={{ fontSize: 12, color: ink(0.5), marginTop: 2 }}>{note}</Txt> : null}
        <View style={{ marginTop: 12 }}><StatusPill status={txn.status} /></View>
        <Txt numberOfLines={2} style={{ fontSize: 13, color: ink(0.6), marginTop: 12, textAlign: 'center' }}>{txn.description}</Txt>
      </Card>

      {txn.status === 'failed' && (
        <View style={{ marginTop: 14, borderRadius: 14, backgroundColor: 'rgba(239,68,68,0.08)', padding: 14 }}>
          <Txt style={{ fontSize: 13, fontWeight: '600', color: '#b91c1c' }}>Payment didn't go through</Txt>
          <Txt style={{ fontSize: 12.5, color: '#b91c1c', marginTop: 4, lineHeight: 19 }}>
            {txn.failureReason || 'The payment could not be completed. If money was debited, it will be returned to you automatically.'}
          </Txt>
        </View>
      )}

      {txn.status === 'pending' && (
        <View style={{ marginTop: 14, borderRadius: 14, backgroundColor: 'rgba(217,119,6,0.1)', padding: 14 }}>
          <Txt style={{ fontSize: 13, fontWeight: '600', color: '#92400e' }}>{awaitingPayment ? 'Waiting for your payment' : 'Waiting for confirmation'}</Txt>
          <Txt style={{ fontSize: 12.5, color: '#92400e', marginTop: 4, lineHeight: 19 }}>
            {awaitingPayment
              ? 'This order will start once the payment is made.'
              : "We're waiting for your bank or wallet to confirm. This usually takes a few minutes. If it doesn't succeed, any money debited is returned automatically."}
          </Txt>
        </View>
      )}

      <Card padded={false} style={{ marginTop: 16, paddingHorizontal: 16, paddingVertical: 6 }}>
        <KeyValue label="Status" value={txn.status === 'partially_refunded' ? 'Partly refunded' : txn.status.charAt(0).toUpperCase() + txn.status.slice(1)} />
        <View style={{ height: 1, backgroundColor: gld(0.15) }} />
        <KeyValue label="Amount" value={fmt(txn.amount, txn.currency)} />
        <View style={{ height: 1, backgroundColor: gld(0.15) }} />
        <KeyValue label="Currency" value={currency ? `${currency.name} (${currency.code})` : txn.currency} />
        <View style={{ height: 1, backgroundColor: gld(0.15) }} />
        <KeyValue label="Paid with" value={txn.methodLabel} />
        <View style={{ height: 1, backgroundColor: gld(0.15) }} />
        <KeyValue label="Date" value={fmtDate(txn.createdAt, true)} />
        {txn.orderId ? (
          <>
            <View style={{ height: 1, backgroundColor: gld(0.15) }} />
            <KeyValue label="Order" value={`#${txn.orderId}`} />
          </>
        ) : null}
        {txn.gatewayRef ? (
          <>
            <View style={{ height: 1, backgroundColor: gld(0.15) }} />
            <KeyValue label="Payment ID" value={txn.gatewayRef} mono />
          </>
        ) : null}
      </Card>

      {config.methods.refunds.enabled && refunds.length > 0 && (
        <View style={{ marginTop: 24 }}>
          <Txt style={{ fontSize: 11, fontWeight: '600', letterSpacing: 1.4, textTransform: 'uppercase', color: gld(0.9), marginBottom: 8 }}>Refund details</Txt>
          <View style={{ gap: 12 }}>
            {refunds.map((r) => (
              <Card key={r.id}>
                <RefundBlock refund={r} />
              </Card>
            ))}
          </View>
        </View>
      )}

      <View style={{ marginTop: 24, gap: 10 }}>
        {awaitingPayment && order ? <Button fullWidth onPress={() => navigate(`/pay/${order.id}`)}>Pay now</Button> : null}
        {order ? (
          <Button fullWidth variant="outline" onPress={() => navigate(`/order-tracking/${order.id}`)}>View order</Button>
        ) : null}
      </View>
    </Page>
  );
}
