// LOCATION: src/components/VisitSafetyAcknowledgement.tsx   (NEW file)
// Mandatory safety acknowledgement for representative (in-person) visit requests.
// Ten individual, UNTICKED checkboxes — no "select all", nothing pre-selected. The request cannot be submitted until every box is ticked.
// useVisitSafetyAck().buildRecord() returns what is stored with the booking: Customer ID, Visit Request ID (filled in when the
// booking is created), each acknowledgement's status + time, the wording version and the Terms version.
import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { useNavigate } from '../nav/router';
import { C, gld, ink, roy } from '../theme';
import { Txt } from '../ui';
import { SAFETY_ACK_ITEMS, SAFETY_ACK_VERSION, TERMS_VERSION, type SafetyAckRecord } from '../data/legalPolicies';

export function useVisitSafetyAck() {
  // id -> time the customer ticked it (null = not ticked)
  const [ticked, setTicked] = useState<Record<string, number | null>>(() =>
    Object.fromEntries(SAFETY_ACK_ITEMS.map((i) => [i.id, null])));

  const toggle = useCallback((id: string) => {
    setTicked((prev) => ({ ...prev, [id]: prev[id] ? null : Date.now() }));
  }, []);

  const allAccepted = SAFETY_ACK_ITEMS.every((i) => !!ticked[i.id]);

  const buildRecord = useCallback((customerId: string): Omit<SafetyAckRecord, 'visitRequestId'> => ({
    customerId,
    ackVersion: SAFETY_ACK_VERSION,
    termsVersion: TERMS_VERSION,
    submittedAt: new Date().toISOString(),
    items: SAFETY_ACK_ITEMS.map((i) => ({
      id: i.id,
      accepted: !!ticked[i.id],
      acceptedAt: ticked[i.id] ? new Date(ticked[i.id] as number).toISOString() : undefined,
    })),
  }), [ticked]);

  return useMemo(() => ({ ticked, toggle, allAccepted, buildRecord }), [ticked, toggle, allAccepted, buildRecord]);
}

export function VisitSafetyAcknowledgement({
  ack, showError,
}: {
  ack: ReturnType<typeof useVisitSafetyAck>;
  /** show a prompt when the customer tried to submit without ticking everything */
  showError?: boolean;
}) {
  const navigate = useNavigate();
  const remaining = SAFETY_ACK_ITEMS.filter((i) => !ack.ticked[i.id]).length;

  return (
    <View style={{ marginTop: 28, borderRadius: 16, borderWidth: 1, borderColor: gld(0.3), backgroundColor: '#fff', padding: 16, gap: 12 }}>
      <View style={{ gap: 4 }}>
        <Txt style={{ fontSize: 13, fontWeight: '700', color: C.royalDark }}>Safety acknowledgement</Txt>
        <Txt style={{ fontSize: 12, lineHeight: 18, color: ink(0.58) }}>
          Please read and tick each statement to request a representative visit. This helps keep the visit safe and respectful for everyone.
        </Txt>
      </View>

      {SAFETY_ACK_ITEMS.map((item) => {
        const on = !!ack.ticked[item.id];
        return (
          <Pressable
            key={item.id}
            onPress={() => ack.toggle(item.id)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: on }}
            style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}
          >
            <View style={{
              width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, marginTop: 1,
              borderColor: on ? C.royal : roy(0.35), backgroundColor: on ? C.royal : '#fff',
              alignItems: 'center', justifyContent: 'center',
            }}>
              {on && <Check size={14} color="#fff" strokeWidth={3} />}
            </View>
            <Txt style={{ flex: 1, fontSize: 12.5, lineHeight: 19, color: ink(0.75) }}>{item.text}</Txt>
          </Pressable>
        );
      })}

      {showError && remaining > 0 && (
        <Txt style={{ fontSize: 12, color: '#ef4444' }}>
          Please tick all {SAFETY_ACK_ITEMS.length} statements to continue ({remaining} remaining).
        </Txt>
      )}

      <Pressable onPress={() => navigate('/legal/terms-of-use')} hitSlop={6}>
        <Txt style={{ fontSize: 12, fontWeight: '600', color: C.goldDark }}>Read the Terms of Use (representative visits and safety)</Txt>
      </Pressable>
    </View>
  );
}