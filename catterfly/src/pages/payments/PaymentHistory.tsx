// LOCATION: src/pages/payments/PaymentHistory.tsx   (NEW FILE)
// Every payment attempt with its status (successful / pending / failed / refunded), amount and currency.
import React, { useMemo, useState } from 'react';
import { Receipt } from 'lucide-react-native';
import { Pressable, ScrollView, View } from 'react-native';
import { Page } from '../../components/layout';
import { DemoNote, EmptyState, InlineError, LoadingBlock, MethodIcon, StatusPill, fmtDate } from '../../components/paymentParts';
import { usePaymentsHub } from '../../contexts/PaymentsHubContext';
import type { PaymentTransaction } from '../../lib/paymentGateway';
import { useNavigate } from '../../nav/router';
import { C, gld, ink, roy } from '../../theme';
import { Card, Txt } from '../../ui';

type Filter = 'all' | 'success' | 'pending' | 'failed' | 'refunded';

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'success', label: 'Successful' },
  { key: 'pending', label: 'Pending' },
  { key: 'failed', label: 'Failed' },
  { key: 'refunded', label: 'Refunded' },
];

const matches = (t: PaymentTransaction, f: Filter) =>
  f === 'all' ? true : f === 'refunded' ? t.status === 'refunded' || t.status === 'partially_refunded' : t.status === f;

export default function PaymentHistory() {
  const navigate = useNavigate();
  const { transactions, loading, error, refresh, fmt, approx } = usePaymentsHub();
  const [filter, setFilter] = useState<Filter>('all');

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: transactions.length, success: 0, pending: 0, failed: 0, refunded: 0 };
    transactions.forEach((t) => {
      (['success', 'pending', 'failed', 'refunded'] as const).forEach((k) => {
        if (matches(t, k)) c[k]++;
      });
    });
    return c;
  }, [transactions]);

  const list = useMemo(() => transactions.filter((t) => matches(t, filter)), [transactions, filter]);

  return (
    <Page title="Payment History" scroll={false} contentStyle={{ paddingTop: 8 }}>
      <View style={{ paddingHorizontal: 20 }}>
        <DemoNote />
        {error ? <InlineError message={error} onRetry={refresh} /> : null}
      </View>

      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 8, paddingBottom: 12 }}>
          {FILTERS.map((f) => {
            const active = filter === f.key;
            return (
              <Pressable
                key={f.key}
                onPress={() => setFilter(f.key)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={{ borderRadius: 999, borderWidth: 1, borderColor: active ? C.goldDark : roy(0.15), backgroundColor: active ? C.goldDark : '#fff', paddingHorizontal: 14, paddingVertical: 7 }}
              >
                <Txt style={{ fontSize: 12.5, fontWeight: '500', color: active ? '#fff' : ink(0.7) }}>{f.label} · {counts[f.key]}</Txt>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
        {loading && !transactions.length ? (
          <LoadingBlock />
        ) : list.length === 0 ? (
          <EmptyState
            icon={<Receipt size={24} color={C.goldDark} />}
            title={transactions.length ? 'Nothing here' : 'No transactions yet'}
            body={transactions.length ? 'No transactions match this filter.' : 'Your payments will appear here once you place an order.'}
          />
        ) : (
          <Card padded={false}>
            {list.map((t, i) => {
              const note = approx(t.amount, t.currency);
              return (
                <Pressable
                  key={t.id}
                  onPress={() => navigate(`/payments/history/${t.id}`)}
                  accessibilityRole="button"
                  accessibilityLabel={`${t.description}, ${fmt(t.amount, t.currency)}`}
                  style={{ paddingHorizontal: 16, paddingVertical: 14, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: gld(0.15) }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <MethodIcon kind={t.method} />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Txt numberOfLines={1} style={{ fontSize: 14, fontWeight: '500' }}>{t.description}</Txt>
                      <Txt numberOfLines={1} style={{ fontSize: 11.5, color: ink(0.5), marginTop: 2 }}>{t.methodLabel} · {fmtDate(t.createdAt)}</Txt>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Txt style={{ fontSize: 14.5, fontWeight: '700', color: t.status === 'failed' ? ink(0.4) : C.royalDark }}>{fmt(t.amount, t.currency)}</Txt>
                      {note ? <Txt style={{ fontSize: 10.5, color: ink(0.45) }}>{note}</Txt> : null}
                    </View>
                  </View>
                  <View style={{ marginTop: 10, marginLeft: 50, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <StatusPill status={t.status} />
                    <Txt style={{ fontSize: 11, color: ink(0.45) }}>{t.currency}{t.orderId ? ` · Order #${t.orderId}` : ''}</Txt>
                  </View>
                </Pressable>
              );
            })}
          </Card>
        )}
      </ScrollView>
    </Page>
  );
}
