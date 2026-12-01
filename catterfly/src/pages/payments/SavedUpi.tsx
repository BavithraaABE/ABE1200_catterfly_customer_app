// LOCATION: src/pages/payments/SavedUpi.tsx   (NEW FILE)
// Saved UPI IDs. The gateway verifies each UPI ID before it is saved; the full ID is shown only to its owner,
// partly masked in the list.
import React, { useState } from 'react';
import { Plus, Smartphone, Trash2 } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { Page } from '../../components/layout';
import { ConfirmSheet, DemoNote, EmptyState, InlineError, LoadingBlock, MethodIcon, useSensitiveGuard } from '../../components/paymentParts';
import { usePaymentsHub } from '../../contexts/PaymentsHubContext';
import { isValidVpa, maskVpa, type SavedUpi as Upi } from '../../lib/paymentGateway';
import { C, ink } from '../../theme';
import { Badge, Button, Card, Field, Sheet, Txt } from '../../ui';

export default function SavedUpi() {
  const { config, upi, loading, error, refresh, addUpi, removeUpi } = usePaymentsHub();
  const { run, sheet } = useSensitiveGuard();
  const [adding, setAdding] = useState(false);
  const [vpa, setVpa] = useState('');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [removing, setRemoving] = useState<Upi | null>(null);

  const max = config.methods.upi.maxSaved;
  const full = upi.length >= max;
  const valid = isValidVpa(vpa);

  const submit = () =>
    run(async () => {
      setFormError(null);
      setBusy(true);
      try {
        await addUpi(vpa);
        setAdding(false);
        setVpa('');
      } catch (e) {
        setFormError(e instanceof Error ? e.message : 'Could not save this UPI ID.');
      } finally {
        setBusy(false);
      }
    });

  const confirmRemove = () => {
    const item = removing;
    if (!item) return;
    run(async () => {
      setBusy(true);
      try {
        await removeUpi(item.id);
        setRemoving(null);
      } catch (e) {
        setRemoving(null);
        setMsg(e instanceof Error ? e.message : 'Could not remove this UPI ID.');
      } finally {
        setBusy(false);
      }
    });
  };

  return (
    <Page
      title="UPI"
      contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24 }}
      bottom={
        config.methods.upi.enabled ? (
          <View>
            <Button fullWidth disabled={full} onPress={() => { setFormError(null); setAdding(true); }}>
              <Plus size={16} color={C.royalDark} />
              <Txt style={{ fontSize: 15, fontWeight: '600' }}>Add UPI ID</Txt>
            </Button>
            {full && <Txt style={{ fontSize: 11.5, color: ink(0.5), textAlign: 'center', marginTop: 8 }}>You can save up to {max} UPI IDs. Remove one to add another.</Txt>}
          </View>
        ) : undefined
      }
    >
      <DemoNote />
      {msg ? <InlineError message={msg} /> : null}
      {error ? <InlineError message={error} onRetry={refresh} /> : null}

      {!config.methods.upi.enabled ? (
        <EmptyState icon={<Smartphone size={24} color={C.goldDark} />} title="UPI is unavailable" body="Saving UPI IDs is switched off right now." />
      ) : loading && !upi.length ? (
        <LoadingBlock />
      ) : upi.length === 0 ? (
        <EmptyState icon={<Smartphone size={24} color={C.goldDark} />} title="No UPI ID saved" body="Save your UPI ID (like name@bank) to pay faster. It's verified before it's saved." />
      ) : (
        <View style={{ gap: 12 }}>
          {upi.map((u) => (
            <Card key={u.id}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <MethodIcon kind="upi" />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Txt numberOfLines={1} style={{ fontSize: 14.5, fontWeight: '600' }}>{maskVpa(u.vpa)}</Txt>
                  <Txt style={{ fontSize: 12, color: ink(0.5), marginTop: 2 }}>Verified UPI ID</Txt>
                </View>
                {u.isDefault ? <Badge>Default</Badge> : null}
                <Pressable onPress={() => setRemoving(u)} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Remove UPI ID ${maskVpa(u.vpa)}`} style={{ padding: 6 }}>
                  <Trash2 size={17} color={C.blush} />
                </Pressable>
              </View>
            </Card>
          ))}
        </View>
      )}

      {adding && (
        <Sheet visible onClose={() => !busy && setAdding(false)}>
          <Txt display style={{ fontSize: 20, fontWeight: '600' }}>Add UPI ID</Txt>
          <Txt style={{ fontSize: 12.5, color: ink(0.55), marginTop: 4, marginBottom: 16 }}>We'll check with your bank app provider that this ID exists.</Txt>
          <Field
            value={vpa}
            onChangeText={(v) => { setVpa(v.replace(/\s/g, '')); setFormError(null); }}
            placeholder="name@bank"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            maxLength={100}
            invalid={!!formError || (vpa.length > 3 && !valid)}
            accessibilityLabel="UPI ID"
          />
          {formError ? <Txt style={{ fontSize: 12, color: '#b91c1c', marginTop: 8 }}>{formError}</Txt> : vpa.length > 3 && !valid ? <Txt style={{ fontSize: 12, color: '#b91c1c', marginTop: 8 }}>Enter a valid UPI ID, like name@bank.</Txt> : null}
          <View style={{ marginTop: 20 }}>
            <Button fullWidth disabled={!valid || busy} onPress={submit}>{busy ? 'Verifying…' : 'Verify & save'}</Button>
          </View>
        </Sheet>
      )}

      <ConfirmSheet
        visible={!!removing}
        title="Remove this UPI ID?"
        message={removing ? `${maskVpa(removing.vpa)} will be removed from your saved UPI IDs.` : ''}
        confirmLabel="Remove UPI ID"
        busy={busy}
        onConfirm={confirmRemove}
        onClose={() => setRemoving(null)}
      />
      {sheet}
    </Page>
  );
}
