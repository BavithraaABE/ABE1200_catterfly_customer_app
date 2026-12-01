// LOCATION: src/pages/payments/SavedCards.tsx   (NEW FILE)
// Saved cards. The card itself is captured ONLY by the payment gateway's secure UI (see lib/paymentGateway.ts →
// setSecureCardSheet). This screen never contains a card-number field and only shows token metadata.
import React, { useState } from 'react';
import { CreditCard, Plus, Star, Trash2 } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { Page } from '../../components/layout';
import { ConfirmSheet, DemoNote, EmptyState, InlineError, LoadingBlock, SecureNote, useSensitiveGuard } from '../../components/paymentParts';
import { usePaymentsHub } from '../../contexts/PaymentsHubContext';
import { cardLabel, isCardExpired, networkLabel, type SavedCard } from '../../lib/paymentGateway';
import { C, gld, ink, rgba } from '../../theme';
import { Badge, Button, Card, Txt } from '../../ui';

export default function SavedCards() {
  const { config, cards, loading, error, refresh, addCard, removeCard, setDefaultCard } = usePaymentsHub();
  const { run, sheet } = useSensitiveGuard();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [removing, setRemoving] = useState<SavedCard | null>(null);

  const max = config.methods.cards.maxSaved;
  const full = cards.length >= max;

  const fail = (e: unknown) => {
    // closing the gateway sheet is not an error
    if (e && typeof e === 'object' && (e as { cancelled?: boolean }).cancelled) return;
    setMsg(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
  };

  const onAdd = () =>
    run(async () => {
      setMsg(null);
      setBusy(true);
      try {
        await addCard(); // opens the gateway's secure card sheet
      } catch (e) {
        fail(e);
      } finally {
        setBusy(false);
      }
    });

  const onRemove = () => {
    const card = removing;
    if (!card) return;
    run(async () => {
      setBusy(true);
      try {
        await removeCard(card.id);
        setRemoving(null);
      } catch (e) {
        setRemoving(null);
        fail(e);
      } finally {
        setBusy(false);
      }
    });
  };

  return (
    <Page
      title="Saved Cards"
      contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24 }}
      bottom={
        config.methods.cards.enabled ? (
          <View>
            <Button fullWidth disabled={busy || full} onPress={onAdd}>
              <Plus size={16} color={C.royalDark} />
              <Txt style={{ fontSize: 15, fontWeight: '600' }}>{busy ? 'Please wait…' : 'Add a card'}</Txt>
            </Button>
            {full && <Txt style={{ fontSize: 11.5, color: ink(0.5), textAlign: 'center', marginTop: 8 }}>You can save up to {max} cards. Remove one to add another.</Txt>}
          </View>
        ) : undefined
      }
    >
      <DemoNote />
      {msg ? <InlineError message={msg} /> : null}
      {error ? <InlineError message={error} onRetry={refresh} /> : null}

      {!config.methods.cards.enabled ? (
        <EmptyState icon={<CreditCard size={24} color={C.goldDark} />} title="Cards are unavailable" body="Saving cards is switched off right now." />
      ) : loading && !cards.length ? (
        <LoadingBlock />
      ) : cards.length === 0 ? (
        <EmptyState icon={<CreditCard size={24} color={C.goldDark} />} title="No saved cards" body="Save a card for faster checkout. You'll enter it on our payment partner's secure screen." />
      ) : (
        <View style={{ gap: 12 }}>
          {cards.map((c) => {
            const expired = isCardExpired(c);
            return (
              <Card key={c.id}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={{ width: 44, height: 30, borderRadius: 6, backgroundColor: C.royal, alignItems: 'center', justifyContent: 'center' }}>
                    <CreditCard size={16} color={C.goldLight} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Txt style={{ fontSize: 14.5, fontWeight: '600' }}>{cardLabel(c)}</Txt>
                    <Txt style={{ fontSize: 12, color: expired ? '#b91c1c' : ink(0.5), marginTop: 2 }}>
                      {expired ? 'Expired' : 'Expires'} {String(c.expMonth).padStart(2, '0')}/{String(c.expYear).slice(-2)}
                      {c.issuer ? ` · ${c.issuer}` : ''}
                    </Txt>
                  </View>
                  <Pressable onPress={() => setRemoving(c)} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Remove ${networkLabel(c.network)} card ending ${c.last4}`} style={{ padding: 6 }}>
                    <Trash2 size={17} color={C.blush} />
                  </Pressable>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, minHeight: 26 }}>
                  {c.isDefault ? (
                    <Badge>Default</Badge>
                  ) : (
                    <Pressable
                      onPress={() => setDefaultCard(c.id).catch(fail)}
                      disabled={expired}
                      hitSlop={8}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 5, opacity: expired ? 0.4 : 1 }}
                    >
                      <Star size={13} color={C.goldDark} />
                      <Txt style={{ fontSize: 12, fontWeight: '500', color: C.goldDark }}>Make default</Txt>
                    </Pressable>
                  )}
                  {expired && (
                    <View style={{ borderRadius: 999, backgroundColor: rgba(C.red, 0.1), paddingHorizontal: 8, paddingVertical: 3 }}>
                      <Txt style={{ fontSize: 10.5, fontWeight: '600', color: '#b91c1c' }}>Can't be used</Txt>
                    </View>
                  )}
                </View>
              </Card>
            );
          })}
        </View>
      )}

      <View style={{ marginTop: 24 }}>
        <SecureNote />
      </View>

      <ConfirmSheet
        visible={!!removing}
        title="Remove this card?"
        message={removing ? `${cardLabel(removing)} will be removed from your saved cards. You can add it again any time.` : ''}
        confirmLabel="Remove card"
        busy={busy}
        onConfirm={onRemove}
        onClose={() => setRemoving(null)}
      />
      {sheet}
    </Page>
  );
}
