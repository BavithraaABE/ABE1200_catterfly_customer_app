// LOCATION: src/pages/Payments.tsx   (NEW FILE)
// Profile → Payments: overview of the customer's payment methods, CATTERFLY Credits, history and refunds.
import React from 'react';
import { ChevronRight, Coins, CreditCard, Receipt, RotateCcw, Smartphone, Wallet } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { Page } from '../components/layout';
import { DemoNote, InlineError, LoadingBlock, SecureNote } from '../components/paymentParts';
import { usePaymentsHub } from '../contexts/PaymentsHubContext';
import { payableCurrencies } from '../lib/paymentConfig';
import { useNavigate } from '../nav/router';
import { C, gld, ink, roy } from '../theme';
import { Card, Sheen, Silk, Txt } from '../ui';

interface Entry {
  key: string;
  icon: typeof CreditCard;
  title: string;
  detail: string;
  to: string;
  badge?: string;
}

export default function Payments() {
  const navigate = useNavigate();
  const { config, loading, error, refresh, cards, upi, wallets, credits, transactions, refunds, fmt } = usePaymentsHub();
  const m = config.methods;

  const pending = transactions.filter((t) => t.status === 'pending').length;
  const refundsOpen = refunds.filter((r) => r.status === 'initiated' || r.status === 'processing').length;
  const linkedWallets = wallets.length;
  const walletProviders = m.wallets.providers.filter((p) => p.enabled);
  const currencies = payableCurrencies(config);

  const entries: Entry[] = [];
  if (m.cards.enabled) entries.push({ key: 'cards', icon: CreditCard, title: 'Saved Cards', detail: cards.length ? `${cards.length} saved` : 'No cards saved', to: '/payments/cards' });
  if (m.upi.enabled) entries.push({ key: 'upi', icon: Smartphone, title: 'UPI', detail: upi.length ? `${upi.length} UPI ID${upi.length > 1 ? 's' : ''} saved` : 'No UPI ID saved', to: '/payments/upi' });
  if (m.wallets.enabled && walletProviders.length) entries.push({ key: 'wallets', icon: Wallet, title: 'Wallets', detail: linkedWallets ? `${linkedWallets} linked` : 'None linked', to: '/payments/wallets' });
  if (m.credits.enabled) entries.push({ key: 'credits', icon: Coins, title: 'CATTERFLY Credits', detail: fmt(credits.balance, credits.currency || m.credits.currency), to: '/payments/credits' });
  if (m.history.enabled) entries.push({ key: 'history', icon: Receipt, title: 'Payment History', detail: transactions.length ? `${transactions.length} transaction${transactions.length > 1 ? 's' : ''}` : 'No transactions yet', to: '/payments/history', badge: pending ? `${pending} pending` : undefined });
  // Refund Details only where a refund actually exists
  if (m.refunds.enabled && refunds.length) entries.push({ key: 'refunds', icon: RotateCcw, title: 'Refund Details', detail: refundsOpen ? `${refundsOpen} in progress` : `${refunds.length} refund${refunds.length > 1 ? 's' : ''}`, to: '/payments/refunds', badge: refundsOpen ? 'In progress' : undefined });

  // "available payment methods" summary
  const available: string[] = [];
  if (m.cards.enabled) available.push('Cards');
  if (m.upi.enabled) available.push('UPI');
  if (m.wallets.enabled) available.push(...walletProviders.map((p) => p.name));
  if (m.credits.enabled) available.push('CATTERFLY Credits');

  return (
    <Page title="Payments" contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32 }}>
      <DemoNote />

      {m.credits.enabled && (
        <Pressable onPress={() => navigate('/payments/credits')}>
          <Silk style={{ borderRadius: 20, padding: 20 }}>
            <Sheen />
            <Txt style={{ color: 'rgba(253,246,236,0.6)', fontSize: 11, letterSpacing: 1.4, textTransform: 'uppercase' }}>CATTERFLY Credits</Txt>
            <Txt display style={{ color: '#fdf6ec', fontSize: 28, fontWeight: '600', marginTop: 6 }}>{fmt(credits.balance, credits.currency || m.credits.currency)}</Txt>
            <Txt style={{ color: C.goldLight, fontSize: 12, marginTop: 4 }}>Available to use on your orders</Txt>
          </Silk>
        </Pressable>
      )}

      {error ? <View style={{ marginTop: 16 }}><InlineError message={error} onRetry={refresh} /></View> : null}

      {loading && !transactions.length && !cards.length ? (
        <LoadingBlock />
      ) : (
        <>
          <Card padded={false} style={{ marginTop: 20 }}>
            {entries.map((e, i) => {
              const Icon = e.icon;
              return (
                <Pressable
                  key={e.key}
                  onPress={() => navigate(e.to)}
                  accessibilityRole="button"
                  accessibilityLabel={`${e.title}, ${e.detail}`}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 15, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: gld(0.15) }}
                >
                  <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: gld(0.14), alignItems: 'center', justifyContent: 'center' }}>
                    <Icon size={16} color={C.goldDark} strokeWidth={1.6} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Txt style={{ fontSize: 14.5, fontWeight: '500' }}>{e.title}</Txt>
                    <Txt numberOfLines={1} style={{ fontSize: 12, color: ink(0.5), marginTop: 2 }}>{e.detail}</Txt>
                  </View>
                  {e.badge ? (
                    <View style={{ borderRadius: 999, backgroundColor: 'rgba(217,119,6,0.14)', paddingHorizontal: 8, paddingVertical: 3 }}>
                      <Txt style={{ fontSize: 10.5, fontWeight: '600', color: '#92400e' }}>{e.badge}</Txt>
                    </View>
                  ) : null}
                  <ChevronRight size={15} color={roy(0.25)} />
                </Pressable>
              );
            })}
            {!entries.length && <Txt style={{ padding: 20, fontSize: 13, color: ink(0.5) }}>No payment options are available right now.</Txt>}
          </Card>

          <View style={{ marginTop: 24 }}>
            <Txt style={{ fontSize: 11, fontWeight: '600', letterSpacing: 1.4, textTransform: 'uppercase', color: gld(0.9), marginBottom: 8 }}>Available payment methods</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {available.map((a) => (
                <View key={a} style={{ borderRadius: 999, borderWidth: 1, borderColor: gld(0.4), backgroundColor: '#fff', paddingHorizontal: 12, paddingVertical: 6 }}>
                  <Txt style={{ fontSize: 12, color: ink(0.75) }}>{a}</Txt>
                </View>
              ))}
            </View>
            {currencies.length > 0 && (
              <Txt style={{ fontSize: 12, color: ink(0.5), marginTop: 12 }}>
                Payments accepted in {currencies.map((c) => `${c.name} (${c.code})`).join(', ')}.
              </Txt>
            )}
          </View>

          <View style={{ marginTop: 24 }}>
            <SecureNote />
          </View>
        </>
      )}
    </Page>
  );
}