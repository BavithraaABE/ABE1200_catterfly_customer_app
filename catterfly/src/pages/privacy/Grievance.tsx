// LOCATION: src/pages/privacy/Grievance.tsx   (NEW file)  — route /privacy-centre/grievance
// (10) Privacy Grievance: submit a privacy-related complaint, or escalate an unresolved request.
// Opened from a request with state { relatedRequestId } it starts on "Escalate" for that request.
import React, { useState } from 'react';
import { View } from 'react-native';
import { Page } from '../../components/layout';
import { CARD, DeliveryNotice, Label, NeedLogin, Notice, RadioRow } from '../../components/privacyParts';
import { usePrivacy } from '../../contexts/PrivacyContext';
import { LEGAL } from '../../data/legalPolicies';
import { REQUEST_TYPE_LABEL, STATUS_LABEL, formatDay, isOpenStatus, type PrivacyRequest } from '../../lib/privacy';
import { useLocation, useNavigate } from '../../nav/router';
import { C, ink } from '../../theme';
import { Button, Field, Txt } from '../../ui';

const TOPICS = [
  'How my personal data is used',
  'My consent choices or a consent I did not give',
  'A privacy request I made',
  'A suspected misuse of, or breach affecting, my data',
  'Something else about my privacy',
];

const eligible = (r: PrivacyRequest) => r.type !== 'grievance' && (isOpenStatus(r.status) || r.status === 'declined' || r.status === 'partly_completed');

export default function Grievance() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const { ready, requests, submitRequest } = usePrivacy();
  const preset = (state as { relatedRequestId?: string } | undefined)?.relatedRequestId;
  const list = requests.filter(eligible);

  const [mode, setMode] = useState<'complaint' | 'escalate' | null>(preset && list.some((r) => r.id === preset) ? 'escalate' : null);
  const [related, setRelated] = useState<string | null>(preset && list.some((r) => r.id === preset) ? preset : null);
  const [topic, setTopic] = useState<string | null>(null);
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<{ request: PrivacyRequest; message: string } | null>(null);

  const valid = details.trim().length >= 15 && ((mode === 'complaint' && !!topic) || (mode === 'escalate' && !!related));

  const send = async () => {
    setBusy(true);
    setError('');
    const head = mode === 'complaint' ? `Topic: ${topic}` : `Escalation of ${related}`;
    const r = await submitRequest({ type: 'grievance', details: `${head}\n\n${details.trim()}`, relatedRequestId: mode === 'escalate' ? related ?? undefined : undefined });
    setBusy(false);
    if (r.ok && r.request) setDone({ request: r.request, message: r.message });
    else setError(r.message);
  };

  if (done) {
    return (
      <Page title="Complaint sent" contentStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 40, gap: 16 }}>
        <View style={[CARD, { gap: 8 }]}>
          <Txt display style={{ fontSize: 18, fontWeight: '600' }}>We have your complaint</Txt>
          <Txt style={{ fontSize: 12.5, lineHeight: 19, color: ink(0.65) }}>{done.message}</Txt>
          <View style={{ padding: 12, borderRadius: 12, backgroundColor: '#F8F4EC' }}>
            <Txt style={{ fontSize: 10.5, color: ink(0.5) }}>Complaint reference</Txt>
            <Txt mono selectable style={{ fontSize: 15, fontWeight: '600' }}>{done.request.id}</Txt>
          </View>
          <Txt style={{ fontSize: 12, lineHeight: 19, color: ink(0.62) }}>We acknowledge within {LEGAL.ackDays} and aim to resolve within {LEGAL.resolveDays}. Please quote the reference in any follow-up.</Txt>
        </View>
        <Button fullWidth onPress={() => navigate(`/privacy-centre/requests/${done.request.id}`, { replace: true })}>Track this complaint</Button>
        <Button fullWidth variant="outline" onPress={() => navigate('/privacy-centre', { replace: true })}>Back to Privacy Centre</Button>
      </Page>
    );
  }

  return (
    <Page title="Privacy complaint" contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 40, gap: 16 }}>
      {!ready ? <NeedLogin /> : <DeliveryNotice />}

      <View style={{ gap: 8 }}>
        <Label>1 · What would you like to do?</Label>
        <RadioRow selected={mode === 'complaint'} onPress={() => setMode('complaint')} title="Make a privacy complaint" subtitle="About how CATTERFLY handles your personal data or your consent." />
        <RadioRow
          selected={mode === 'escalate'}
          onPress={() => setMode('escalate')}
          title="Escalate an unresolved request"
          subtitle={list.length ? 'A request that is still open, was declined or only partly done.' : 'You have no request that can be escalated right now.'}
          disabled={list.length === 0}
        />
      </View>

      {mode === 'complaint' ? (
        <View style={{ gap: 8 }}>
          <Label>2 · What is it about?</Label>
          {TOPICS.map((t) => (
            <RadioRow key={t} selected={topic === t} onPress={() => setTopic(t)} title={t} />
          ))}
        </View>
      ) : null}

      {mode === 'escalate' ? (
        <View style={{ gap: 8 }}>
          <Label>2 · Which request?</Label>
          {list.map((r) => (
            <RadioRow key={r.id} selected={related === r.id} onPress={() => setRelated(r.id)} title={`${REQUEST_TYPE_LABEL[r.type]} · ${r.id}`} subtitle={`${STATUS_LABEL[r.status]} · submitted ${formatDay(r.submittedAt)}`} />
          ))}
        </View>
      ) : null}

      {mode ? (
        <View style={{ gap: 8 }}>
          <Label>3 · Tell us what happened</Label>
          <Field value={details} onChangeText={setDetails} multiline numberOfLines={5} maxLength={1500} placeholder="What went wrong, and what would you like us to do?" style={{ minHeight: 120 }} accessibilityLabel="Complaint details" />
          <Txt style={{ fontSize: 10.5, color: ink(0.4), textAlign: 'right' }}>{details.trim().length < 15 ? 'A few more words please (15 or more). ' : ''}{details.length}/1500 — please do not include card numbers, PINs, passwords or OTPs.</Txt>
        </View>
      ) : null}

      <Notice title="Your other options">
        You do not have to use this form first. You can also write to the Grievance Officer ({LEGAL.grievanceEmail}), approach a consumer commission, or, for personal data matters, the Data Protection Board where that applies. Using one route does not close the others.
      </Notice>

      {error ? <Txt style={{ fontSize: 12, color: C.red }} accessibilityRole="alert">{error}</Txt> : null}
      <Button fullWidth disabled={!valid || busy || !ready} onPress={() => void send()}>{busy ? 'Sending…' : 'Submit complaint'}</Button>
    </Page>
  );
}