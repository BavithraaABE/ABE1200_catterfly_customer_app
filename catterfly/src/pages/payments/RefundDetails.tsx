// LOCATION: src/pages/payments/RefundDetails.tsx   (NEW FILE)
// Refund Details — only reachable when the customer has at least one refund (see Payments.tsx).
import React, { useMemo } from 'react';
import { RotateCcw } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { Page } from '../../components/layout';
import { DemoNote, EmptyState, InlineError, LoadingBlock, RefundBlock } from '../../components/paymentParts';
import { usePaymentsHub } from '../../contexts/PaymentsHubContext';
import { useNavigate } from '../../nav/router';
import { C, gld, ink } from '../../theme';
import { Card, Txt } from '../../ui';

export default function RefundDetails() {
  const navigate = useNavigate();
  const { refunds, getTransaction, loading, error, refresh, fmt } = usePaymentsHub();

  // totals per currency (refunds can be in different currencies)
  const totals = useMemo(() => {
    const m = new Map<string, { done: number; open: number }>();
    refunds.forEach((r) => {
      const t = m.get(r.currency) ?? { done: 0, open: 0 };
      if (r.status === 'completed') t.done += r.amount;
      else if (r.status === 'initiated' || r.status === 'processing') t.open += r.amount;
      m.set(r.currency, t);
    });
    return [...m.entries()];
  }, [refunds]);

  return (
    <Page title="Refund Details" contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32 }}>
      <DemoNote />
      {error ? <InlineError message={error} onRetry={refresh} /> : null}

      {loading && !refunds.length ? (
        <LoadingBlock />
      ) : refunds.length === 0 ? (
        <EmptyState icon={<RotateCcw size={24} color={C.goldDark} />} title="No refunds" body="If an order is cancelled or a payment is returned, the refund will appear here." />
      ) : (
        <>
          <Card style={{ gap: 10 }}>
            {totals.map(([cur, t]) => (
              <View key={cur} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <View>
                  <Txt style={{ fontSize: 11.5, color: ink(0.5) }}>Refunded so far</Txt>
                  <Txt display style={{ fontSize: 20, fontWeight: '600', marginTop: 2 }}>{fmt(t.done, cur)}</Txt>
                </View>
                {t.open > 0 ? (
                  <View style={{ alignItems: 'flex-end' }}>
                    <Txt style={{ fontSize: 11.5, color: ink(0.5) }}>In progress</Txt>
                    <Txt display style={{ fontSize: 20, fontWeight: '600', color: '#92400e', marginTop: 2 }}>{fmt(t.open, cur)}</Txt>
                  </View>
                ) : null}
              </View>
            ))}
          </Card>

          <View style={{ marginTop: 16, gap: 12 }}>
            {refunds.map((r) => {
              const txn = getTransaction(r.transactionId);
              return (
                <Pressable key={r.id} onPress={() => navigate(`/payments/history/${r.transactionId}`)} accessibilityRole="button" accessibilityLabel="Open the original payment">
                  <Card>
                    <RefundBlock refund={r} title={txn ? `${txn.description}${r.orderId ? ` · #${r.orderId}` : ''}` : r.orderId ? `Order #${r.orderId}` : undefined} />
                    <View style={{ height: 1, backgroundColor: gld(0.15), marginTop: 6 }} />
                    <Txt style={{ fontSize: 12, fontWeight: '500', color: C.goldDark, marginTop: 10 }}>View original payment ›</Txt>
                  </Card>
                </Pressable>
              );
            })}
          </View>
        </>
      )}
    </Page>
  );
}
