// LOCATION: src/pages/privacy/PrivacyCentre.tsx   (NEW file)  — route /privacy-centre
// Privacy Centre home: (1) Privacy Overview, a summary of the consent dashboard (2), the routes into every privacy action,
// the customer's latest requests (9) and the privacy contact (12).
import React from 'react';
import { Pressable, View } from 'react-native';
import { ChevronRight, ClipboardList, FileSearch, FileText, History, Lock, Mail, MessageSquareWarning, ShieldCheck, SlidersHorizontal, Trash2 } from 'lucide-react-native';
import { Page } from '../../components/layout';
import { CARD, DeliveryNotice, Label, NeedLogin, Notice, RequestPill } from '../../components/privacyParts';
import { usePrivacy } from '../../contexts/PrivacyContext';
import { LEGAL } from '../../data/legalPolicies';
import { REQUEST_TYPE_LABEL, CONSENT_PURPOSES, formatDay, isPlaceholder, type PrivacyRequest } from '../../lib/privacy';
import { useNavigate } from '../../nav/router';
import { C, gld, ink } from '../../theme';
import { Txt } from '../../ui';

/** What personal data is used for — mirrors section 2 of the Privacy Policy (keep the two in step). */
const DATA_USE: { data: string; why: string }[] = [
  { data: 'Name, mobile number, email', why: 'Create your account, contact you about orders and appointments, give support.' },
  { data: 'Sign-in details and device identifier', why: 'Check it is you, keep your account secure, confirm sensitive actions.' },
  { data: 'Addresses and (if you allow it) device location', why: 'Check we serve your area, arrange visits you request, deliver your order.' },
  { data: 'Fabric, garment and order choices', why: 'Process, stitch, deliver and support your order.' },
  { data: 'Measurements', why: 'Prepare the garment you selected.' },
  { data: 'Photographs you provide', why: 'Match designs, give AI-assisted suggestions you ask for, show your profile picture.' },
  { data: 'Payment references and masked saved details', why: 'Confirm payment, process refunds, show payment history. Full card details and UPI PIN are never stored by us.' },
  { data: 'Visit, support and grievance records', why: 'Run the visit safely, resolve your queries and complaints, keep a record.' },
];

function Row({ icon: Icon, title, subtitle, to, danger }: { icon: any; title: string; subtitle: string; to: string; danger?: boolean }) {
  const navigate = useNavigate();
  return (
    <Pressable onPress={() => navigate(to)} accessibilityRole="button" accessibilityLabel={title} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13 }}>
      <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: danger ? 'rgba(184,87,122,0.12)' : gld(0.12), alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={16} color={danger ? C.blush : C.goldDark} strokeWidth={1.6} />
      </View>
      <View style={{ flex: 1 }}>
        <Txt style={{ fontSize: 13.5, fontWeight: '600', color: danger ? C.blush : C.royalDark }}>{title}</Txt>
        <Txt style={{ fontSize: 11, lineHeight: 16, color: ink(0.5), marginTop: 1 }}>{subtitle}</Txt>
      </View>
      <ChevronRight size={16} color={ink(0.3)} />
    </Pressable>
  );
}

const Divider = () => <View style={{ height: 1, backgroundColor: gld(0.12) }} />;

export default function PrivacyCentre() {
  const navigate = useNavigate();
  const { ready, consentFor, requests, acceptanceCurrent } = usePrivacy();
  const counts = { active: 0, off: 0, pending: 0 };
  CONSENT_PURPOSES.forEach((p) => {
    const s = consentFor(p.id).status;
    if (s === 'active') counts.active++;
    else if (s === 'pending') counts.pending++;
    else counts.off++;
  });
  const latest: PrivacyRequest[] = requests.slice(0, 2);

  return (
    <Page title="Privacy Centre" contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 40, gap: 16 }}>
      <Txt style={{ fontSize: 12, lineHeight: 19, color: ink(0.55) }}>Your privacy choices and rights, in one place. Nothing here is switched on for you — every choice is yours.</Txt>

      {!ready ? <NeedLogin /> : <DeliveryNotice />}

      {/* 1 · Privacy Overview */}
      <View style={CARD}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: gld(0.12), alignItems: 'center', justifyContent: 'center' }}>
            <ShieldCheck size={17} color={C.goldDark} />
          </View>
          <Txt display style={{ fontSize: 16, fontWeight: '600', flex: 1 }}>What we use your data for</Txt>
        </View>
        <View style={{ gap: 10 }}>
          {DATA_USE.map((d) => (
            <View key={d.data} style={{ gap: 2 }}>
              <Txt style={{ fontSize: 12, fontWeight: '600' }}>{d.data}</Txt>
              <Txt style={{ fontSize: 11.5, lineHeight: 17, color: ink(0.55) }}>{d.why}</Txt>
            </View>
          ))}
        </View>
        <Txt style={{ fontSize: 11.5, lineHeight: 17, color: ink(0.6), marginTop: 12 }}>We do not sell personal data. Optional uses of your images need your separate permission below.</Txt>
        <Pressable onPress={() => navigate('/legal/privacy-policy')} accessibilityRole="link" style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 }}>
          <FileText size={14} color={C.goldDark} />
          <Txt style={{ flex: 1, fontSize: 12.5, fontWeight: '600', color: C.goldDark }}>Read the full Privacy Policy</Txt>
          <ChevronRight size={14} color={C.goldDark} />
        </Pressable>
        <Pressable onPress={() => navigate('/legal/customer-consent-photo-usage')} accessibilityRole="link" style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 }}>
          <FileText size={14} color={C.goldDark} />
          <Txt style={{ flex: 1, fontSize: 12.5, fontWeight: '600', color: C.goldDark }}>Photo consent and usage policy</Txt>
          <ChevronRight size={14} color={C.goldDark} />
        </Pressable>
      </View>

      {/* 2 · Consent Dashboard (summary) */}
      <View style={CARD}>
        <Label>Your consent choices</Label>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {[
            { n: counts.active, t: 'Active', c: C.emerald },
            { n: counts.off, t: 'Withdrawn / declined', c: C.blush },
            { n: counts.pending, t: 'Pending', c: C.goldDark },
          ].map((x) => (
            <View key={x.t} style={{ flex: 1, alignItems: 'center', padding: 10, borderRadius: 14, backgroundColor: '#F8F4EC' }}>
              <Txt display style={{ fontSize: 22, fontWeight: '700', color: x.c }}>{x.n}</Txt>
              <Txt style={{ fontSize: 10.5, color: ink(0.55), textAlign: 'center' }}>{x.t}</Txt>
            </View>
          ))}
        </View>
        <Pressable onPress={() => navigate('/privacy-centre/consents')} accessibilityRole="button" style={{ marginTop: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12, borderRadius: 999, backgroundColor: C.royal }}>
          <SlidersHorizontal size={15} color="#fff" />
          <Txt style={{ fontSize: 13, fontWeight: '600', color: '#fff' }}>Manage consent choices</Txt>
        </Pressable>
      </View>

      {ready && !acceptanceCurrent ? (
        <Pressable onPress={() => navigate('/privacy-centre/history')} accessibilityRole="button" style={[CARD, { gap: 4, borderColor: C.goldDark }]}>
          <Txt style={{ fontSize: 13, fontWeight: '600' }}>Please confirm the current Terms and Privacy Policy</Txt>
          <Txt style={{ fontSize: 11.5, lineHeight: 18, color: ink(0.6) }}>We could not find your agreement to the versions now in force. Tap to read and confirm. Your orders and account keep working meanwhile.</Txt>
        </Pressable>
      ) : null}

      {/* actions */}
      <View style={[CARD, { paddingVertical: 4 }]}>
        <Row icon={FileSearch} title="Access, correct or erase my data" subtitle="Send a personal data request" to="/privacy-centre/data-request" />
        <Divider />
        <Row icon={ClipboardList} title="Track my requests" subtitle="Request ID, date, status and response" to="/privacy-centre/requests" />
        <Divider />
        <Row icon={MessageSquareWarning} title="Privacy complaint" subtitle="Raise a grievance or escalate a request" to="/privacy-centre/grievance" />
        <Divider />
        <Row icon={History} title="Policy and consent history" subtitle="Policy versions and every choice you have made" to="/privacy-centre/history" />
        <Divider />
        <Row icon={Mail} title="Contact the privacy team" subtitle="Privacy contact and grievance route" to="/privacy-centre/contact" />
        <Divider />
        <Row icon={Trash2} title="Delete my account" subtitle="What is removed and what we must keep" to="/privacy-centre/delete-account" danger />
      </View>

      {/* 9 · latest requests */}
      {latest.length > 0 ? (
        <View style={CARD}>
          <Label>Recent requests</Label>
          {latest.map((r: PrivacyRequest, i: number) => (
            <Pressable
              key={r.id}
              onPress={() => navigate(`/privacy-centre/requests/${r.id}`)}
              accessibilityRole="button"
              style={{ paddingVertical: 10, gap: 4, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: gld(0.12) }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <Txt style={{ fontSize: 12.5, fontWeight: '600' }}>{REQUEST_TYPE_LABEL[r.type]}</Txt>
                <RequestPill status={r.status} />
              </View>
              <Txt style={{ fontSize: 11, color: ink(0.5) }}>{r.id} · {formatDay(r.submittedAt)}</Txt>
            </Pressable>
          ))}
        </View>
      ) : null}

      {/* 12 · contact (short) */}
      <View style={[CARD, { gap: 4 }]}>
        <Label>Privacy contact</Label>
        <Txt style={{ fontSize: 12.5, fontWeight: '600' }}>{LEGAL.privacyContact}</Txt>
        <Txt style={{ fontSize: 12, color: ink(0.6) }}>{LEGAL.privacyEmail}</Txt>
        {isPlaceholder(LEGAL.privacyEmail) ? <Txt style={{ fontSize: 10.5, color: ink(0.4) }}>Until this is published, privacy mail goes to {LEGAL.supportEmail}.</Txt> : null}
      </View>

      <Notice>
        Rights and timelines follow the law that applies at the time. The Digital Personal Data Protection framework is being brought into force in stages, and this Privacy Centre is built to support each right as it applies.
      </Notice>
      <Txt style={{ fontSize: 10, lineHeight: 16, color: ink(0.4) }}>Draft wording — to be reviewed by CATTERFLY and an Indian lawyer before publication.</Txt>
      <View style={{ alignItems: 'center' }}>
        <Lock size={12} color={ink(0.25)} />
      </View>
    </Page>
  );
}