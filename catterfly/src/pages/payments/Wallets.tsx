// LOCATION: src/pages/payments/Wallets.tsx   (NEW FILE)
// Wallets the business accepts (configured in payment_config → methods.wallets.providers) and which ones the customer has linked.
import React, { useState } from 'react';
import { Wallet } from 'lucide-react-native';
import { View } from 'react-native';
import { Page } from '../../components/layout';
import { ConfirmSheet, DemoNote, EmptyState, InlineError, LoadingBlock, MethodIcon, SecureNote, useSensitiveGuard } from '../../components/paymentParts';
import { usePaymentsHub } from '../../contexts/PaymentsHubContext';
import { C, ink } from '../../theme';
import { Button, Card, Txt } from '../../ui';

export default function Wallets() {
  const { config, wallets, loading, error, refresh, linkWallet, unlinkWallet, fmt } = usePaymentsHub();
  const { run, sheet } = useSensitiveGuard();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [unlinking, setUnlinking] = useState<string | null>(null);

  const m = config.methods.wallets;
  const providers = m.providers.filter((p) => p.enabled);
  const linkedOf = (id: string) => wallets.find((w) => w.providerId === id);
  const nameOf = (id: string) => m.providers.find((p) => p.id === id)?.name ?? id;

  const link = (id: string) =>
    run(async () => {
      setMsg(null);
      setBusyId(id);
      try {
        await linkWallet(id);
      } catch (e) {
        if (!(e && typeof e === 'object' && (e as { cancelled?: boolean }).cancelled)) setMsg(e instanceof Error ? e.message : 'Could not link this wallet.');
      } finally {
        setBusyId(null);
      }
    });

  const unlink = () => {
    const id = unlinking;
    if (!id) return;
    run(async () => {
      setBusyId(id);
      try {
        await unlinkWallet(id);
      } catch (e) {
        setMsg(e instanceof Error ? e.message : 'Could not unlink this wallet.');
      } finally {
        setBusyId(null);
        setUnlinking(null);
      }
    });
  };

  return (
    <Page title="Wallets" contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24 }}>
      <DemoNote />
      {msg ? <InlineError message={msg} /> : null}
      {error ? <InlineError message={error} onRetry={refresh} /> : null}

      {!m.enabled || providers.length === 0 ? (
        <EmptyState icon={<Wallet size={24} color={C.goldDark} />} title="Wallets are unavailable" body="No wallets can be linked right now." />
      ) : loading && !wallets.length ? (
        <LoadingBlock />
      ) : (
        <View style={{ gap: 12 }}>
          {providers.map((p) => {
            const w = linkedOf(p.id);
            const busy = busyId === p.id;
            return (
              <Card key={p.id}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <MethodIcon kind="wallet" />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Txt style={{ fontSize: 14.5, fontWeight: '600' }}>{p.name}</Txt>
                    <Txt numberOfLines={1} style={{ fontSize: 12, color: ink(0.5), marginTop: 2 }}>
                      {w ? `Linked${w.linkedAs ? ` · ${w.linkedAs}` : ''}${w.balance !== undefined ? ` · Balance ${fmt(w.balance, w.currency)}` : ''}` : 'Not linked'}
                    </Txt>
                  </View>
                  <Button
                    variant={w ? 'outline' : 'gold'}
                    disabled={busy}
                    onPress={() => (w ? setUnlinking(p.id) : link(p.id))}
                    style={{ minWidth: 92 }}
                  >
                    <Txt style={{ fontSize: 13, fontWeight: '600', color: w ? C.blush : C.royalDark }}>{busy ? '…' : w ? 'Unlink' : 'Link'}</Txt>
                  </Button>
                </View>
              </Card>
            );
          })}
        </View>
      )}

      <View style={{ marginTop: 24 }}>
        <SecureNote text={`Wallets are linked through the wallet provider's own verification, handled by ${config.gateway.displayName}. CATTERFLY never sees your wallet PIN or password.`} />
      </View>

      <ConfirmSheet
        visible={!!unlinking}
        title="Unlink this wallet?"
        message={unlinking ? `${nameOf(unlinking)} will be removed from your saved payment methods. You can link it again any time.` : ''}
        confirmLabel="Unlink wallet"
        busy={!!busyId}
        onConfirm={unlink}
        onClose={() => setUnlinking(null)}
      />
      {sheet}
    </Page>
  );
}
