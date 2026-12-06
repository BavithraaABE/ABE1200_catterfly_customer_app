// LOCATION: src/pages/privacy/ConsentDashboard.tsx   (NEW file)  — route /privacy-centre/consents
// (2) Consent Dashboard — active, withdrawn and pending choices with dates and versions
// (3) Service photograph consent   (4) Optional AI development consent   (5) Promotional image consent
// (6) Withdraw consent (every card has it; the withdrawal date/time is recorded)
// Each consent is its own card, none is pre-ticked, and none is bundled with another.
import React from 'react';
import { View } from 'react-native';
import { Page } from '../../components/layout';
import { CARD, ConsentCard, ConsentPill, DeliveryNotice, Label, NeedLogin, Notice, useConfirm } from '../../components/privacyParts';
import { usePrivacy } from '../../contexts/PrivacyContext';
import { CONSENT_PURPOSES, formatWhen } from '../../lib/privacy';
import { gld, ink } from '../../theme';
import { Txt } from '../../ui';

export default function ConsentDashboard() {
  const { ready, consentFor } = usePrivacy();
  const { show, node } = useConfirm();
  const service = CONSENT_PURPOSES.filter((p) => p.kind === 'service');
  const optional = CONSENT_PURPOSES.filter((p) => p.kind === 'optional');

  return (
    <Page title="Consent choices" overlay={node} contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 90, gap: 16 }}>
      {!ready ? <NeedLogin /> : <DeliveryNotice />}

      {/* 2 · dashboard */}
      <View style={CARD}>
        <Label>Dashboard</Label>
        {CONSENT_PURPOSES.map((p, i) => {
          const s = consentFor(p.id);
          const when = s.event ? formatWhen(s.status === 'withdrawn' ? s.event.withdrawnAt ?? s.event.at : s.event.at) : '—';
          return (
            <View key={p.id} style={{ paddingVertical: 10, gap: 4, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: gld(0.12) }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <Txt style={{ flex: 1, fontSize: 12.5, fontWeight: '600' }}>{p.title}</Txt>
                <ConsentPill status={s.status} />
              </View>
              <Txt style={{ fontSize: 10.5, color: ink(0.5) }}>
                {s.status === 'pending' && !s.event ? 'No choice made yet' : `${when} · wording ${s.event?.purposeVersion ?? p.version} · policy ${s.event?.policyVersion ?? '—'}`}
              </Txt>
            </View>
          );
        })}
      </View>

      {/* 3 · service photographs */}
      <View style={{ gap: 10 }}>
        <Label>Photographs for your service</Label>
        <Notice>
          These are only for the photo feature you choose to use. Saying no never stops you buying fabric or receiving standard stitching.
        </Notice>
        {service.map((p) => (
          <ConsentCard key={p.id} purpose={p} onDone={show} />
        ))}
      </View>

      {/* 4 + 5 · optional */}
      <View style={{ gap: 10 }}>
        <Label>Optional — separate from your orders</Label>
        <Notice>
          These are off unless you switch them on, are asked for separately, and have no effect on any order, price or service if you leave them off. You can switch them off again at any time.
        </Notice>
        {optional.map((p) => (
          <ConsentCard key={p.id} purpose={p} onDone={show} />
        ))}
      </View>

      <Txt style={{ fontSize: 10.5, lineHeight: 16, color: ink(0.45) }}>
        Withdrawal applies from the moment you withdraw. Use that has already happened lawfully is not undone, and records of your choices are kept as proof of what you agreed to and when.
      </Txt>
    </Page>
  );
}