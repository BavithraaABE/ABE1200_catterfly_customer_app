// LOCATION: src/pages/privacy/PolicyHistory.tsx   (NEW file)  — route /privacy-centre/history
// (11) Policy and Consent History: the policy versions in force, and every consent record with its exact wording.
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { ChevronDown, ChevronRight, ChevronUp } from 'lucide-react-native';
import { Page } from '../../components/layout';
import { CARD, Label, NeedLogin, Notice } from '../../components/privacyParts';
import { usePrivacy } from '../../contexts/PrivacyContext';
import { LEGAL } from '../../data/legalPolicies';
import { CONSENT_POLICY_VERSION, PRIVACY_POLICY_VERSION, TERMS_VERSION, formatWhen, getPurpose, type ConsentEvent } from '../../lib/privacy';
import { useNavigate } from '../../nav/router';
import { C, gld, ink } from '../../theme';
import { Button, Txt } from '../../ui';

const CHOICE_TEXT = { granted: 'Agreed', declined: 'Said no', withdrawn: 'Withdrew' } as const;
const CHOICE_COLOR = { granted: C.emerald, declined: ink(0.6), withdrawn: C.blush } as const;

function EventRow({ e }: { e: ConsentEvent }) {
  const [open, setOpen] = useState(false);
  const p = getPurpose(e.purposeId);
  return (
    <View style={{ paddingVertical: 12, gap: 4, borderTopWidth: 1, borderTopColor: gld(0.12) }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Txt style={{ flex: 1, fontSize: 12.5, fontWeight: '600' }}>{p.title}</Txt>
        <Txt style={{ fontSize: 11.5, fontWeight: '600', color: CHOICE_COLOR[e.choice] }}>{CHOICE_TEXT[e.choice]}</Txt>
      </View>
      <Txt style={{ fontSize: 10.5, color: ink(0.5) }}>{formatWhen(e.withdrawnAt ?? e.at)}</Txt>
      <Txt style={{ fontSize: 10.5, color: ink(0.5) }}>Wording {e.purposeVersion} · policy {e.policyVersion}{e.referenceId ? ` · image ${e.referenceId}` : ''}</Txt>
      <Txt style={{ fontSize: 10.5, color: ink(0.4) }}>Record {e.id} · {e.synced ? 'received by CATTERFLY' : 'saved on this phone'}</Txt>
      <Pressable onPress={() => setOpen((v) => !v)} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
        <Txt style={{ fontSize: 11.5, fontWeight: '600', color: C.goldDark }}>{open ? 'Hide' : 'Show'} the wording you saw</Txt>
        {open ? <ChevronUp size={13} color={C.goldDark} /> : <ChevronDown size={13} color={C.goldDark} />}
      </Pressable>
      {open ? (
        <View style={{ padding: 10, borderRadius: 10, backgroundColor: '#F8F4EC' }}>
          <Txt style={{ fontSize: 11, lineHeight: 17, color: ink(0.68) }}>{e.wording}</Txt>
        </View>
      ) : null}
    </View>
  );
}

export default function PolicyHistory() {
  const navigate = useNavigate();
  const { ready, history, acceptances, acceptanceCurrent, acceptCurrentPolicies } = usePrivacy();
  const policies = [
    { title: 'Privacy Policy', version: PRIVACY_POLICY_VERSION, to: '/legal/privacy-policy' },
    { title: 'Customer Consent and Photo Usage Policy', version: CONSENT_POLICY_VERSION, to: '/legal/customer-consent-photo-usage' },
    { title: 'Terms of Use', version: TERMS_VERSION, to: '/legal/terms-of-use' },
  ];

  return (
    <Page title="Policy and consent history" contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 40, gap: 16 }}>
      {!ready ? <NeedLogin /> : null}

      <View style={CARD}>
        <Label>Policies in force</Label>
        {policies.map((p, i) => (
          <Pressable key={p.title} onPress={() => navigate(p.to)} accessibilityRole="link" style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 11, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: gld(0.12) }}>
            <View style={{ flex: 1 }}>
              <Txt style={{ fontSize: 12.5, fontWeight: '600' }}>{p.title}</Txt>
              <Txt style={{ fontSize: 10.5, color: ink(0.5) }}>Version {p.version} · effective {LEGAL.effectiveDate}</Txt>
            </View>
            <ChevronRight size={15} color={ink(0.3)} />
          </Pressable>
        ))}
        <Txt style={{ fontSize: 10.5, lineHeight: 16, color: ink(0.45), marginTop: 6 }}>When a policy changes in a way that matters, we tell you in the app before it takes effect and show the new version here.</Txt>
      </View>

      <View style={CARD}>
        <Label>Terms and Privacy Policy acceptance</Label>
        {acceptances.length === 0 ? (
          <Txt style={{ fontSize: 12, lineHeight: 19, color: ink(0.55) }}>No acceptance is on record for this account yet.</Txt>
        ) : (
          [...acceptances].reverse().map((a) => (
            <View key={a.id} style={{ paddingVertical: 8, gap: 2, borderTopWidth: 1, borderTopColor: gld(0.12) }}>
              <Txt style={{ fontSize: 12.5, fontWeight: '600' }}>Agreed {formatWhen(a.at)}</Txt>
              <Txt style={{ fontSize: 10.5, color: ink(0.5) }}>Terms of Use {a.termsVersion} · Privacy Policy {a.privacyVersion}</Txt>
              <Txt style={{ fontSize: 10.5, color: ink(0.4) }}>"{a.wording}" · Record {a.id}</Txt>
            </View>
          ))
        )}
        {ready && !acceptanceCurrent ? (
          <View style={{ marginTop: 10, gap: 8 }}>
            <Txt style={{ fontSize: 11.5, lineHeight: 18, color: ink(0.62) }}>The Terms of Use or Privacy Policy have changed since you last agreed. Please read them and confirm.</Txt>
            <Button fullWidth onPress={acceptCurrentPolicies}>I have read and agree to the current versions</Button>
          </View>
        ) : null}
      </View>

      <View style={CARD}>
        <Label>Your consent records</Label>
        {history.length === 0 ? (
          <Txt style={{ fontSize: 12, lineHeight: 19, color: ink(0.55) }}>You have not made any consent choices yet. Every choice you make, including withdrawals, will be listed here with its date, time and the exact wording you saw.</Txt>
        ) : (
          history.map((e) => <EventRow key={e.id} e={e} />)
        )}
      </View>

      <Notice>Records are only ever added to. A withdrawal is a new entry; your earlier agreement stays on record so you can see what was agreed, when, and until when.</Notice>
    </Page>
  );
}