// LOCATION: src/pages/privacy/DataRequest.tsx   (NEW file)  — route /privacy-centre/data-request
// (7) Personal Data Request: access, correct or erase personal data, subject to applicable law.
// The customer picks the type and the data themselves (nothing is pre-selected), proves it is them (OTP re-check),
// and the request goes to the privacy team with a request ID that can be tracked.
import React, { useState } from 'react';
import { Share, View } from 'react-native';
import { Download } from 'lucide-react-native';
import { Page } from '../../components/layout';
import { ReauthSheet } from '../../components/ReauthSheet';
import { CARD, CheckRow, DeliveryNotice, Label, NeedLogin, Notice, PillButton, RadioRow } from '../../components/privacyParts';
import { useAuth } from '../../contexts/AuthContext';
import { useMeasurement } from '../../contexts/MeasurementContext';
import { useOrders } from '../../contexts/OrderContext';
import { usePrivacy } from '../../contexts/PrivacyContext';
import { useUser } from '../../contexts/UserContext';
import { buildMyDataText } from '../../lib/exportMyData';
import { DATA_CATEGORIES, PRIVACY_RIGHTS_IN_FORCE, formatWhen, type DataCategoryId, type PrivacyRequest } from '../../lib/privacy';
import { useNavigate } from '../../nav/router';
import { C, ink } from '../../theme';
import { Button, Field, Txt } from '../../ui';

type Kind = 'access' | 'correction' | 'erasure';

const KINDS: { id: Kind; title: string; subtitle: string }[] = [
  { id: 'access', title: 'Access my data', subtitle: 'Get a summary of the personal data CATTERFLY holds about me.' },
  { id: 'correction', title: 'Correct my data', subtitle: 'Fix, complete or update something that is wrong or missing.' },
  { id: 'erasure', title: 'Erase my data', subtitle: 'Ask CATTERFLY to delete personal data it no longer needs.' },
];

export default function DataRequest() {
  const navigate = useNavigate();
  const { needsReauth } = useAuth();
  const { ready, submitRequest } = usePrivacy();
  const { user, addresses } = useUser();
  const { savedMeasurements, bookings } = useMeasurement();
  const { orders } = useOrders();

  const [kind, setKind] = useState<Kind | null>(null);
  const [cats, setCats] = useState<DataCategoryId[]>([]);
  const [details, setDetails] = useState('');
  const [reauth, setReauth] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<{ request: PrivacyRequest; message: string } | null>(null);

  const needsDetails = kind === 'correction';
  const valid = !!kind && cats.length > 0 && (!needsDetails || details.trim().length >= 10);

  const toggle = (id: DataCategoryId) => setCats((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));

  const send = async () => {
    if (!kind) return;
    setBusy(true);
    setError('');
    const r = await submitRequest({ type: kind, details, categories: cats });
    setBusy(false);
    if (r.ok && r.request) setDone({ request: r.request, message: r.message });
    else setError(r.message);
  };
  const onSubmit = () => (needsReauth() ? setReauth(true) : void send());

  const quickCopy = () =>
    Share.share({ title: 'My Catterfly Data', message: buildMyDataText({ user, addresses, measurements: savedMeasurements, bookings, orders }) }).catch(() => setError('Could not open the share sheet. Please try again.'));

  if (done) {
    return (
      <Page title="Request sent" contentStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 40, gap: 16 }}>
        <View style={[CARD, { gap: 8 }]}>
          <Txt display style={{ fontSize: 18, fontWeight: '600' }}>We have your request</Txt>
          <Txt style={{ fontSize: 12.5, lineHeight: 19, color: ink(0.65) }}>{done.message}</Txt>
          <View style={{ padding: 12, borderRadius: 12, backgroundColor: '#F8F4EC', marginTop: 4 }}>
            <Txt style={{ fontSize: 10.5, color: ink(0.5) }}>Request ID</Txt>
            <Txt mono style={{ fontSize: 15, fontWeight: '600' }} selectable>{done.request.id}</Txt>
            <Txt style={{ fontSize: 10.5, color: ink(0.5), marginTop: 6 }}>Submitted {formatWhen(done.request.submittedAt)}</Txt>
          </View>
        </View>
        <Button fullWidth onPress={() => navigate(`/privacy-centre/requests/${done.request.id}`, { replace: true })}>Track this request</Button>
        <Button fullWidth variant="outline" onPress={() => navigate('/privacy-centre', { replace: true })}>Back to Privacy Centre</Button>
      </Page>
    );
  }

  return (
    <Page title="Personal data request" contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 40, gap: 16 }}>
      {!ready ? <NeedLogin /> : <DeliveryNotice />}

      <View style={{ gap: 8 }}>
        <Label>1 · What do you want to do?</Label>
        {KINDS.map((k) => {
          const open = PRIVACY_RIGHTS_IN_FORCE[k.id];
          return <RadioRow key={k.id} selected={kind === k.id} onPress={() => setKind(k.id)} title={k.title} subtitle={open ? k.subtitle : `${k.subtitle} (opens when the law brings this right into force)`} disabled={!open} />;
        })}
      </View>

      <View style={{ gap: 4 }}>
        <Label>2 · Which data?</Label>
        <View style={CARD}>
          {DATA_CATEGORIES.map((c) => (
            <CheckRow key={c.id} checked={cats.includes(c.id)} onChange={() => toggle(c.id)}>{c.label}</CheckRow>
          ))}
        </View>
      </View>

      <View style={{ gap: 8 }}>
        <Label>3 · Details {needsDetails ? '(required)' : '(optional)'}</Label>
        <Field
          value={details}
          onChangeText={setDetails}
          multiline
          numberOfLines={4}
          maxLength={1000}
          placeholder={kind === 'correction' ? 'What is wrong, and what should it say?' : 'Anything that helps us find or understand your request'}
          style={{ minHeight: 96 }}
          accessibilityLabel="Request details"
        />
        <Txt style={{ fontSize: 10.5, color: ink(0.4), textAlign: 'right' }}>{details.length}/1000 — please do not include card numbers, PINs, passwords or OTPs.</Txt>
      </View>

      {kind === 'erasure' ? (
        <Notice tone="warn" title="Some records cannot be erased">
          CATTERFLY must keep some records, such as orders, invoices and payment references, for the period the law requires, and may keep others to handle a dispute or prevent fraud. We will tell you what we erased and what we kept, and why.
        </Notice>
      ) : null}
      {kind === 'access' ? (
        <View style={[CARD, { gap: 10 }]}>
          <Txt style={{ fontSize: 12, lineHeight: 18, color: ink(0.6) }}>Want a copy of what is in this app right now? You can save or share it immediately. Your formal request still covers everything CATTERFLY holds.</Txt>
          <View style={{ flexDirection: 'row' }}>
            <PillButton label="Save / share a copy now" onPress={quickCopy} />
          </View>
        </View>
      ) : null}

      <Notice>
        Requests are handled as the law allows. We may ask for reasonable proof of identity first, so we will verify your phone with a one-time code before sending. Where we cannot do everything you ask, we will say what we did and why.
      </Notice>

      {error ? <Txt style={{ fontSize: 12, color: C.red }} accessibilityRole="alert">{error}</Txt> : null}
      <Button fullWidth disabled={!valid || busy || !ready} onPress={onSubmit}>{busy ? 'Sending…' : 'Submit request'}</Button>

      <ReauthSheet visible={reauth} onCancel={() => setReauth(false)} onSuccess={() => { setReauth(false); void send(); }} />
    </Page>
  );
}