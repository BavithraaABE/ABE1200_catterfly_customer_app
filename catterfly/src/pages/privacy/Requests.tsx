// LOCATION: src/pages/privacy/Requests.tsx   (NEW file)  — routes /privacy-centre/requests and /privacy-centre/requests/:id
// (9) Request Tracking: request ID, submission date, status and the privacy team's response.
import React from 'react';
import { Pressable, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { Page } from '../../components/layout';
import { CARD, DeliveryNotice, Label, NeedLogin, Notice, RequestPill } from '../../components/privacyParts';
import { usePrivacy } from '../../contexts/PrivacyContext';
import { LEGAL } from '../../data/legalPolicies';
import { REQUEST_TYPE_LABEL, STATUS_LABEL, formatDay, formatWhen, isOpenStatus } from '../../lib/privacy';
import { useNavigate, useParams } from '../../nav/router';
import { C, gld, ink } from '../../theme';
import { Button, Txt } from '../../ui';

export function RequestList() {
  const navigate = useNavigate();
  const { ready, requests, refresh, refreshing } = usePrivacy();
  return (
    <Page title="My requests" contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 40, gap: 14 }}>
      {!ready ? <NeedLogin /> : <DeliveryNotice />}

      {ready && requests.length === 0 ? (
        <View style={[CARD, { gap: 6 }]}>
          <Txt style={{ fontSize: 14, fontWeight: '600' }}>No requests yet</Txt>
          <Txt style={{ fontSize: 12, lineHeight: 19, color: ink(0.6) }}>When you ask to access, correct or erase your data, close your account or raise a privacy complaint, it appears here with its status.</Txt>
          <View style={{ marginTop: 8 }}>
            <Button fullWidth onPress={() => navigate('/privacy-centre/data-request')}>Make a data request</Button>
          </View>
        </View>
      ) : null}

      {requests.map((r) => (
        <Pressable key={r.id} onPress={() => navigate(`/privacy-centre/requests/${r.id}`)} accessibilityRole="button" accessibilityLabel={`${REQUEST_TYPE_LABEL[r.type]}, ${STATUS_LABEL[r.status]}`} style={[CARD, { gap: 8 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Txt style={{ flex: 1, fontSize: 14, fontWeight: '600' }}>{REQUEST_TYPE_LABEL[r.type]}</Txt>
            <ChevronRight size={16} color={ink(0.3)} />
          </View>
          <RequestPill status={r.status} />
          <Txt mono style={{ fontSize: 11.5, color: ink(0.7) }}>{r.id}</Txt>
          <Txt style={{ fontSize: 11, color: ink(0.5) }}>Submitted {formatDay(r.submittedAt)}</Txt>
          {r.response ? (
            <Txt numberOfLines={2} style={{ fontSize: 11.5, lineHeight: 17, color: ink(0.62) }}>Reply: {r.response.text}</Txt>
          ) : (
            <Txt style={{ fontSize: 11, color: ink(0.4) }}>No reply yet</Txt>
          )}
          {!r.synced ? <Txt style={{ fontSize: 10.5, color: C.goldDark }}>Waiting to be sent to the privacy team</Txt> : null}
        </Pressable>
      ))}

      {ready && requests.length > 0 ? (
        <Pressable onPress={() => void refresh()} disabled={refreshing} accessibilityRole="button" style={{ alignSelf: 'center', paddingVertical: 8, paddingHorizontal: 16 }}>
          <Txt style={{ fontSize: 12, fontWeight: '600', color: C.goldDark }}>{refreshing ? 'Checking…' : 'Check for updates'}</Txt>
        </Pressable>
      ) : null}
    </Page>
  );
}

export function RequestDetail() {
  const navigate = useNavigate();
  const { id = '' } = useParams<{ id: string }>();
  const { ready, getRequest } = usePrivacy();
  const r = getRequest(id);
  const parent = r?.relatedRequestId ? getRequest(r.relatedRequestId) : undefined;

  if (!r) {
    return (
      <Page title="Request" contentStyle={{ paddingHorizontal: 20, paddingTop: 12, gap: 14 }}>
        {!ready ? <NeedLogin /> : <Notice title="Request not found">We could not find request {id} on this account.</Notice>}
        <Button fullWidth variant="outline" onPress={() => navigate('/privacy-centre/requests', { replace: true })}>All requests</Button>
      </Page>
    );
  }

  const canEscalate = r.type !== 'grievance' && (isOpenStatus(r.status) || r.status === 'declined' || r.status === 'partly_completed');

  return (
    <Page title="Request" contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 40, gap: 16 }}>
      <DeliveryNotice />
      <View style={[CARD, { gap: 8 }]}>
        <Txt display style={{ fontSize: 17, fontWeight: '600' }}>{REQUEST_TYPE_LABEL[r.type]}</Txt>
        <RequestPill status={r.status} />
        <View style={{ gap: 2, marginTop: 4 }}>
          <Txt style={{ fontSize: 10.5, color: ink(0.5) }}>Request ID</Txt>
          <Txt mono selectable style={{ fontSize: 14, fontWeight: '600' }}>{r.id}</Txt>
        </View>
        <View style={{ gap: 2 }}>
          <Txt style={{ fontSize: 10.5, color: ink(0.5) }}>Submitted</Txt>
          <Txt style={{ fontSize: 12.5 }}>{formatWhen(r.submittedAt)}</Txt>
        </View>
        {parent ? (
          <Txt onPress={() => navigate(`/privacy-centre/requests/${parent.id}`)} accessibilityRole="link" style={{ fontSize: 12, fontWeight: '600', color: C.goldDark }}>About request {parent.id}</Txt>
        ) : r.relatedRequestId ? (
          <Txt style={{ fontSize: 12, color: ink(0.6) }}>About request {r.relatedRequestId}</Txt>
        ) : null}
        {!r.synced ? <Txt style={{ fontSize: 11, color: C.goldDark }}>Waiting to be sent to the privacy team.</Txt> : null}
      </View>

      <View style={[CARD, { gap: 6 }]}>
        <Label>Response</Label>
        {r.response ? (
          <>
            <Txt style={{ fontSize: 12.5, lineHeight: 20, color: ink(0.75) }}>{r.response.text}</Txt>
            <Txt style={{ fontSize: 10.5, color: ink(0.45) }}>{formatWhen(r.response.at)}</Txt>
          </>
        ) : (
          <Txt style={{ fontSize: 12, lineHeight: 19, color: ink(0.55) }}>
            No reply yet. We acknowledge a complaint within {LEGAL.ackDays} and aim to resolve it within {LEGAL.resolveDays}. If you have not heard from us by then, you can escalate.
          </Txt>
        )}
      </View>

      <View style={[CARD, { gap: 0 }]}>
        <Label>Status history</Label>
        {[...r.events].reverse().map((e, i, all) => (
          <View key={`${e.status}-${e.at}-${i}`} style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ alignItems: 'center' }}>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: i === 0 ? C.goldDark : gld(0.5), marginTop: 4 }} />
              {i < all.length - 1 ? <View style={{ width: 1.5, flex: 1, backgroundColor: gld(0.3) }} /> : null}
            </View>
            <View style={{ flex: 1, paddingBottom: 14, gap: 1 }}>
              <Txt style={{ fontSize: 12.5, fontWeight: '600' }}>{STATUS_LABEL[e.status]}</Txt>
              <Txt style={{ fontSize: 10.5, color: ink(0.5) }}>{formatWhen(e.at)} · {e.by === 'customer' ? 'you' : e.by === 'privacy-team' ? 'privacy team' : 'system'}</Txt>
              {e.note ? <Txt style={{ fontSize: 11.5, lineHeight: 17, color: ink(0.62) }}>{e.note}</Txt> : null}
            </View>
          </View>
        ))}
      </View>

      {r.details ? (
        <View style={[CARD, { gap: 6 }]}>
          <Label>What you sent</Label>
          <Txt style={{ fontSize: 12, lineHeight: 19, color: ink(0.68) }}>{r.details}</Txt>
        </View>
      ) : null}

      {canEscalate ? (
        <Button fullWidth variant="outline" onPress={() => navigate('/privacy-centre/grievance', { state: { relatedRequestId: r.id } })}>Not resolved? Escalate</Button>
      ) : null}
    </Page>
  );
}