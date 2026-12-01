// LOCATION: src/pages/payments/Credits.tsx   (NEW FILE)
// CATTERFLY Credits: balance + ledger (credits added, used on orders, refunds received as credit, expiries).
import React from 'react';
import { Coins } from 'lucide-react-native';
import { View } from 'react-native';
import { Page } from '../../components/layout';
import { DemoNote, EmptyState, InlineError, LoadingBlock, fmtDate } from '../../components/paymentParts';
import { usePaymentsHub } from '../../contexts/PaymentsHubContext';
import type { CreditEntry } from '../../lib/paymentGateway';
import { C, gld, ink } from '../../theme';
import { Card, Sheen, Silk, Txt } from '../../ui';

const LABEL: Record<CreditEntry['type'], string> = { credit: 'Credits added', debit: 'Used on an order', refund: 'Refund received as credits', expiry: 'Credits expired' };

export default function Credits() {
  const { config, credits, loading, error, refresh, fmt } = usePaymentsHub();
  const currency = credits.currency || config.methods.credits.currency;
  const ledger = [...credits.ledger].sort((a, b) => b.at - a.at);

  // soonest expiry among credits that are still valid — a heads-up, not a promise (the server decides)
  const now = Date.now();
  const expiring = ledger.filter((e) => e.expiresAt && e.expiresAt > now && (e.type === 'credit' || e.type === 'refund')).sort((a, b) => (a.expiresAt ?? 0) - (b.expiresAt ?? 0))[0];

  return (
    <Page title="CATTERFLY Credits" contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32 }}>
      <DemoNote />
      {error ? <InlineError message={error} onRetry={refresh} /> : null}

      <Silk style={{ borderRadius: 20, padding: 22, alignItems: 'center' }}>
        <Sheen />
        <Coins size={26} color={C.goldLight} />
        <Txt style={{ color: 'rgba(253,246,236,0.6)', fontSize: 11, letterSpacing: 1.4, textTransform: 'uppercase', marginTop: 10 }}>Available balance</Txt>
        <Txt display style={{ color: '#fdf6ec', fontSize: 32, fontWeight: '600', marginTop: 4 }}>{fmt(credits.balance, currency)}</Txt>
        {expiring?.expiresAt ? <Txt style={{ color: C.goldLight, fontSize: 11.5, marginTop: 8 }}>Some credits are valid until {fmtDate(expiring.expiresAt)}</Txt> : null}
      </Silk>

      <Txt style={{ fontSize: 11, fontWeight: '600', letterSpacing: 1.4, textTransform: 'uppercase', color: gld(0.9), marginTop: 24, marginBottom: 8 }}>Credit activity</Txt>

      {loading && !ledger.length ? (
        <LoadingBlock />
      ) : ledger.length === 0 ? (
        <EmptyState icon={<Coins size={24} color={C.goldDark} />} title="No credit activity yet" body="Credits from refunds and offers will show up here." />
      ) : (
        <Card padded={false}>
          {ledger.map((e, i) => {
            const out = e.type === 'debit' || e.type === 'expiry';
            return (
              <View key={e.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 14, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: gld(0.15) }}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Txt numberOfLines={2} style={{ fontSize: 14, fontWeight: '500' }}>{e.note || LABEL[e.type]}</Txt>
                  <Txt style={{ fontSize: 11.5, color: ink(0.5), marginTop: 2 }}>
                    {LABEL[e.type]} · {fmtDate(e.at)}
                  </Txt>
                </View>
                <Txt style={{ fontSize: 14, fontWeight: '700', color: out ? ink(0.75) : '#047857' }}>{fmt(out ? -e.amount : e.amount, e.currency, { sign: 'always' })}</Txt>
              </View>
            );
          })}
        </Card>
      )}
    </Page>
  );
}
