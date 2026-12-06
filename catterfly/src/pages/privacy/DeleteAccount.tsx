// LOCATION: src/pages/privacy/DeleteAccount.tsx   (NEW file)  — route /privacy-centre/delete-account
// (8) Account Deletion Request: explains the consequences and separates CLOSING THE ACCOUNT from the records the law makes
// CATTERFLY keep. The request goes to the privacy team; the app itself never erases order or transaction records.
import React, { useState } from 'react';
import { View } from 'react-native';
import { Check, X } from 'lucide-react-native';
import { Page } from '../../components/layout';
import { ReauthSheet } from '../../components/ReauthSheet';
import { CARD, CheckRow, DeliveryNotice, Label, NeedLogin, Notice, RequestPill } from '../../components/privacyParts';
import { useAuth } from '../../contexts/AuthContext';
import { useOrders } from '../../contexts/OrderContext';
import { usePaymentsHub } from '../../contexts/PaymentsHubContext';
import { usePrivacy } from '../../contexts/PrivacyContext';
import { DELETION_ACKS, DELETION_REMOVED, DELETION_RETAINED, formatWhen, isOpenStatus } from '../../lib/privacy';
import { useNavigate } from '../../nav/router';
import { C, gld, ink } from '../../theme';
import { Button, Field, Txt } from '../../ui';

function Bullets({ items, icon: Icon, color }: { items: string[]; icon: any; color: string }) {
  return (
    <View style={{ gap: 8 }}>
      {items.map((t) => (
        <View key={t} style={{ flexDirection: 'row', gap: 10 }}>
          <Icon size={14} color={color} style={{ marginTop: 3 }} />
          <Txt style={{ flex: 1, fontSize: 12, lineHeight: 18, color: ink(0.68) }}>{t}</Txt>
        </View>
      ))}
    </View>
  );
}

export default function DeleteAccount() {
  const navigate = useNavigate();
  const { needsReauth } = useAuth();
  const { ready, requests, submitRequest } = usePrivacy();
  const { orders } = useOrders();
  const { credits } = usePaymentsHub();

  const [acks, setAcks] = useState<string[]>([]);
  const [reason, setReason] = useState('');
  const [reauth, setReauth] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const existing = requests.find((r) => r.type === 'account_deletion' && isOpenStatus(r.status));
  const inProgress = orders.filter((o) => o.stage !== 'Delivered').length;
  const unpaid = orders.filter((o) => o.paymentStatus === 'pending').length;
  const hasCredits = (credits?.balance ?? 0) > 0;
  const allTicked = DELETION_ACKS.every((a) => acks.includes(a.id));

  const toggle = (id: string) => setAcks((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]));

  const send = async () => {
    setBusy(true);
    setError('');
    const r = await submitRequest({
      type: 'account_deletion',
      details: reason,
      acknowledgements: DELETION_ACKS.filter((a) => acks.includes(a.id)).map((a) => a.text),
    });
    setBusy(false);
    if (r.ok && r.request) navigate(`/privacy-centre/requests/${r.request.id}`, { replace: true });
    else setError(r.message);
  };

  return (
    <Page title="Delete my account" contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 40, gap: 16 }}>
      {!ready ? <NeedLogin /> : <DeliveryNotice />}

      <Notice tone="warn" title="Closing your account is not the same as erasing everything">
        Closing your account removes your login and the details you saved. CATTERFLY must still keep certain records for the period the law requires. Those are held securely, are not used for marketing, and are deleted when the retention period ends.
      </Notice>

      {existing ? (
        <View style={[CARD, { gap: 8 }]}>
          <Txt style={{ fontSize: 14, fontWeight: '600' }}>You have already asked to delete your account</Txt>
          <RequestPill status={existing.status} />
          <Txt style={{ fontSize: 12, color: ink(0.6) }}>Request {existing.id} · sent {formatWhen(existing.submittedAt)}</Txt>
          <Button fullWidth onPress={() => navigate(`/privacy-centre/requests/${existing.id}`)}>Track this request</Button>
        </View>
      ) : (
        <>
          <View style={[CARD, { gap: 10 }]}>
            <Label>What is removed when your account is closed</Label>
            <Bullets items={DELETION_REMOVED} icon={X} color={C.blush} />
          </View>

          <View style={[CARD, { gap: 10 }]}>
            <Label>What we must keep, and why</Label>
            <Bullets items={DELETION_RETAINED} icon={Check} color={C.goldDark} />
            <Txt style={{ fontSize: 11, lineHeight: 17, color: ink(0.5) }}>How long each is kept is listed in section 8 of the Privacy Policy. We will tell you in our reply what we kept.</Txt>
            <Txt onPress={() => navigate('/legal/privacy-policy')} accessibilityRole="link" style={{ fontSize: 12, fontWeight: '600', color: C.goldDark }}>Read the retention section</Txt>
          </View>

          {inProgress > 0 || unpaid > 0 || hasCredits ? (
            <View style={[CARD, { gap: 6, borderColor: 'rgba(184,87,122,0.4)' }]}>
              <Label>Please check before you go</Label>
              {inProgress > 0 ? <Txt style={{ fontSize: 12, lineHeight: 18, color: ink(0.68) }}>• You have {inProgress} order{inProgress > 1 ? 's' : ''} not yet delivered. Closing your account does not cancel an order. Contact support first if you want to cancel one.</Txt> : null}
              {unpaid > 0 ? <Txt style={{ fontSize: 12, lineHeight: 18, color: ink(0.68) }}>• {unpaid} order{unpaid > 1 ? 's are' : ' is'} awaiting payment.</Txt> : null}
              {hasCredits ? <Txt style={{ fontSize: 12, lineHeight: 18, color: ink(0.68) }}>• You have CATTERFLY Credits of ₹{credits.balance.toLocaleString('en-IN')}. They will be lost when the account is closed.</Txt> : null}
            </View>
          ) : null}

          <View style={{ gap: 8 }}>
            <Label>Reason (optional)</Label>
            <Field value={reason} onChangeText={setReason} multiline numberOfLines={3} maxLength={500} placeholder="Tell us why, if you would like to" style={{ minHeight: 76 }} accessibilityLabel="Reason for deleting the account" />
          </View>

          <View style={CARD}>
            <Label>Please confirm</Label>
            {DELETION_ACKS.map((a) => (
              <CheckRow key={a.id} checked={acks.includes(a.id)} onChange={() => toggle(a.id)}>{a.text}</CheckRow>
            ))}
          </View>

          <Txt style={{ fontSize: 11, lineHeight: 17, color: ink(0.5), borderLeftWidth: 2, borderLeftColor: gld(0.5), paddingLeft: 10 }}>
            This sends a request to the privacy team; it does not delete anything instantly. If you change your mind, contact the privacy team before it is completed.
          </Txt>
          {error ? <Txt style={{ fontSize: 12, color: C.red }} accessibilityRole="alert">{error}</Txt> : null}
          <Button fullWidth color={C.blush} variant="outline" borderColor="rgba(184,87,122,0.5)" disabled={!allTicked || busy || !ready} onPress={() => (needsReauth() ? setReauth(true) : void send())}>
            {busy ? 'Sending…' : 'Request account deletion'}
          </Button>
        </>
      )}

      <ReauthSheet visible={reauth} onCancel={() => setReauth(false)} onSuccess={() => { setReauth(false); void send(); }} />
    </Page>
  );
}