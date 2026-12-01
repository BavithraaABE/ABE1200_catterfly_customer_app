// LOCATION: src/pages/AlterationRequest.tsx   (NEW FILE)
// Free alteration request for a delivered order  (My Membership → Free alterations → /alteration/:id).
// The allowance is checked and recorded by MembershipPlanContext.requestAlteration():
//   Essentials = N per order · Signature = one pool per membership year (N set by Admin in the plan config).
// Needs: route /alteration/:id in App.tsx, contexts/MembershipPlanContext.tsx, lib/catterflyPlans.ts.
import React, { useState } from 'react';
import { CheckCircle2, Scissors } from 'lucide-react-native';
import { TextInput, View } from 'react-native';
import { Page } from '../components/layout';
import { useOrders } from '../contexts/OrderContext';
import { usePlanMembership } from '../contexts/MembershipPlanContext';
import { useNavigate, useParams } from '../nav/router';
import { C, gld, ink } from '../theme';
import { Button, Card, Txt } from '../ui';

export default function AlterationRequest() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { orders } = useOrders();
  const plan = usePlanMembership();
  const order = orders.find((o) => o.id === id);

  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  if (!order) {
    return (
      <Page title="Free alteration" contentStyle={{ padding: 20 }}>
        <Txt style={{ color: ink(0.6) }}>We could not find this order.</Txt>
      </Page>
    );
  }

  const delivered = order.stage === 'Delivered';
  const left = plan.alterationsLeft(order.id);
  const limit = plan.alterationLimit(order.id);
  const canSend = delivered && left > 0 && note.trim().length >= 5 && !sending && !result?.ok;

  const send = async () => {
    if (!canSend) return;
    setSending(true);
    const r = await plan.requestAlteration(order.id, note.trim());
    setSending(false);
    setResult(r);
  };

  return (
    <Page title="Free alteration" contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 40 }}>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: gld(0.15), alignItems: 'center', justifyContent: 'center' }}>
          <Scissors size={18} color={C.goldDark} />
        </View>
        <View style={{ flex: 1 }}>
          <Txt numberOfLines={1} style={{ fontSize: 14, fontWeight: '700' }}>{order.designName}</Txt>
          <Txt style={{ fontSize: 11, color: ink(0.5), marginTop: 1 }}>Order #{order.id} · {order.stage}</Txt>
        </View>
      </Card>

      <Card style={{ marginTop: 14 }}>
        <Txt style={{ fontSize: 11, color: ink(0.55) }}>Your free alterations ({plan.isSignature ? 'Signature · this membership year' : 'Essentials · this order'})</Txt>
        <Txt display style={{ fontSize: 24, fontWeight: '700', color: C.royal, marginTop: 2 }}>
          {left} <Txt style={{ fontSize: 12, color: ink(0.5) }}>of {limit} left</Txt>
        </Txt>
        {!plan.isSignature && left === 0 ? (
          <Txt style={{ fontSize: 12, color: ink(0.6), marginTop: 8 }}>
            Upgrade to Signature for {plan.config.signatureAlterationsPerYear} free alterations every membership year.
          </Txt>
        ) : null}
      </Card>

      {!delivered ? (
        <Txt style={{ marginTop: 16, fontSize: 12, color: ink(0.6) }}>Alterations can be requested once the order has been delivered.</Txt>
      ) : result?.ok ? (
        <Card style={{ marginTop: 16, flexDirection: 'row', gap: 10, alignItems: 'center' }}>
          <CheckCircle2 size={20} color={C.goldDark} />
          <View style={{ flex: 1 }}>
            <Txt style={{ fontSize: 13, fontWeight: '700' }}>Request sent</Txt>
            <Txt style={{ fontSize: 12, color: ink(0.6), marginTop: 2 }}>{result.message}</Txt>
          </View>
        </Card>
      ) : (
        <>
          <Txt style={{ marginTop: 18, fontSize: 12, fontWeight: '600' }}>What needs altering?</Txt>
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="e.g. Blouse sleeves are slightly long; please shorten by 1 inch"
            placeholderTextColor={ink(0.35)}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            style={{ marginTop: 8, minHeight: 100, borderRadius: 14, borderWidth: 1, borderColor: gld(0.35), backgroundColor: '#fff', padding: 12, fontSize: 13, color: ink(0.9) }}
          />
          {result && !result.ok ? <Txt style={{ marginTop: 10, fontSize: 12, color: '#b91c1c' }}>{result.message}</Txt> : null}
          <Button fullWidth disabled={!canSend} onPress={send} style={{ marginTop: 16 }}>
            {sending ? 'Sending…' : left > 0 ? 'Send alteration request' : 'No free alterations left'}
          </Button>
          <Txt style={{ marginTop: 10, fontSize: 11, color: ink(0.45) }}>Minor alterations only, as per the CATTERFLY alteration policy.</Txt>
        </>
      )}

      {result?.ok ? (
        <Button fullWidth variant="outline" onPress={() => navigate('/my-membership')} style={{ marginTop: 16 }}>Back to My Membership</Button>
      ) : null}
    </Page>
  );
}