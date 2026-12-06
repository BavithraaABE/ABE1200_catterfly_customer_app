// LOCATION: src/components/privacyParts.tsx   (NEW file)
// Building blocks shared by the Privacy Centre screens (src/pages/privacy/*).
import React, { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { Check, CheckCircle2, ChevronDown, ChevronUp, Info, ShieldAlert } from 'lucide-react-native';
import { C, gld, ink, roy } from '../theme';
import { Toggle, Txt } from '../ui';
import { usePrivacy } from '../contexts/PrivacyContext';
import {
  AI_DEVELOPMENT_USE_ACTIVE,
  STATUS_LABEL,
  formatWhen,
  type ConsentPurpose,
  type ConsentState,
  type ConsentStatus,
  type RequestStatus,
} from '../lib/privacy';

export const CARD = { backgroundColor: '#fff', borderRadius: 20, borderWidth: 1, borderColor: gld(0.18), padding: 16 } as const;

export function Label({ children }: { children: ReactNode }) {
  return <Txt style={{ fontSize: 10, fontWeight: '600', letterSpacing: 1.5, textTransform: 'uppercase', color: gld(0.9), marginBottom: 8 }}>{children}</Txt>;
}

export function Notice({ tone = 'info', title, children }: { tone?: 'info' | 'warn'; title?: string; children: ReactNode }) {
  const warn = tone === 'warn';
  const Icon = warn ? ShieldAlert : Info;
  return (
    <View style={{ flexDirection: 'row', gap: 10, padding: 13, borderRadius: 14, backgroundColor: warn ? 'rgba(184,87,122,0.08)' : '#F8F4EC', borderWidth: 1, borderColor: warn ? 'rgba(184,87,122,0.25)' : gld(0.2) }}>
      <Icon size={16} color={warn ? C.blush : C.goldDark} style={{ marginTop: 1 }} />
      <View style={{ flex: 1, gap: 3 }}>
        {title ? <Txt style={{ fontSize: 12, fontWeight: '600', color: C.royalDark }}>{title}</Txt> : null}
        {typeof children === 'string' ? <Txt style={{ fontSize: 11.5, lineHeight: 18, color: ink(0.62) }}>{children}</Txt> : children}
      </View>
    </View>
  );
}

/** Tells the customer, honestly, where their records go. */
export function DeliveryNotice() {
  const { connected } = usePrivacy();
  if (connected) return null;
  return (
    <Notice title="Saved on this phone">
      This app build is not connected to CATTERFLY's privacy-team system yet. Your choices and requests are recorded here with their date and time, and are sent automatically once the connection is switched on.
    </Notice>
  );
}

const STATUS_STYLE: Record<ConsentStatus, { bg: string; fg: string; text: string }> = {
  active: { bg: 'rgba(5,150,105,0.12)', fg: C.emerald, text: 'Active' },
  withdrawn: { bg: 'rgba(184,87,122,0.12)', fg: C.blush, text: 'Withdrawn' },
  declined: { bg: ink(0.07), fg: ink(0.6), text: 'Declined' },
  pending: { bg: gld(0.18), fg: C.goldDark, text: 'Pending' },
};

export function ConsentPill({ status }: { status: ConsentStatus }) {
  const s = STATUS_STYLE[status];
  return (
    <View style={{ alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, backgroundColor: s.bg }}>
      <Txt style={{ fontSize: 10.5, fontWeight: '600', color: s.fg }}>{s.text}</Txt>
    </View>
  );
}

const REQ_STYLE: Record<RequestStatus, { bg: string; fg: string }> = {
  submitted: { bg: gld(0.18), fg: C.goldDark },
  acknowledged: { bg: roy(0.1), fg: C.royal },
  in_review: { bg: roy(0.1), fg: C.royal },
  completed: { bg: 'rgba(5,150,105,0.12)', fg: C.emerald },
  partly_completed: { bg: 'rgba(5,150,105,0.12)', fg: C.emerald },
  declined: { bg: 'rgba(184,87,122,0.12)', fg: C.blush },
};

export function RequestPill({ status }: { status: RequestStatus }) {
  const s = REQ_STYLE[status];
  return (
    <View style={{ alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, backgroundColor: s.bg }}>
      <Txt style={{ fontSize: 10.5, fontWeight: '600', color: s.fg }}>{STATUS_LABEL[status]}</Txt>
    </View>
  );
}

/** A clear confirmation after a change. Stays until dismissed or replaced; announced to screen readers. */
export function ConfirmBanner({ message, onClose }: { message: string; onClose: () => void }) {
  useEffect(() => {
    const t = setTimeout(onClose, 6000);
    return () => clearTimeout(t);
  }, [message, onClose]);
  return (
    <Pressable
      onPress={onClose}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 13, borderRadius: 14, backgroundColor: '#ECFDF5', borderWidth: 1, borderColor: 'rgba(5,150,105,0.4)', shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 4 }}
    >
      <CheckCircle2 size={17} color={C.emerald} />
      <Txt style={{ flex: 1, fontSize: 12, lineHeight: 18, color: C.royalDark }}>{message}</Txt>
    </Pressable>
  );
}

/** Floating confirmation at the bottom of the screen (visible wherever the customer has scrolled to). Put `node` in the Page's `overlay`. */
export function useConfirm() {
  const [message, setMessage] = useState('');
  const clear = useCallback(() => setMessage(''), []);
  const node = message ? (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, bottom: 24 }}>
      <ConfirmBanner message={message} onClose={clear} />
    </View>
  ) : null;
  return { show: setMessage, node };
}

/** An untouched, unticked box. The customer has to tick it themselves. */
export function CheckRow({ checked, onChange, children }: { checked: boolean; onChange: () => void; children: ReactNode }) {
  return (
    <Pressable onPress={onChange} accessibilityRole="checkbox" accessibilityState={{ checked }} style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start', paddingVertical: 8 }}>
      <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: checked ? C.goldDark : ink(0.3), backgroundColor: checked ? C.goldDark : '#fff', alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
        {checked ? <Check size={14} color="#fff" strokeWidth={3} /> : null}
      </View>
      <Txt style={{ flex: 1, fontSize: 12.5, lineHeight: 19, color: ink(0.75) }}>{children}</Txt>
    </Pressable>
  );
}

/** Single-choice row (nothing selected until the customer taps). */
export function RadioRow({ selected, onPress, title, subtitle, disabled }: { selected: boolean; onPress: () => void; title: string; subtitle?: string; disabled?: boolean }) {
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected, disabled }}
      style={{ flexDirection: 'row', gap: 12, alignItems: 'center', padding: 12, borderRadius: 14, borderWidth: 1.5, borderColor: selected ? C.goldDark : roy(0.12), backgroundColor: selected ? gld(0.08) : '#fff', opacity: disabled ? 0.5 : 1 }}
    >
      <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: selected ? C.goldDark : ink(0.3), alignItems: 'center', justifyContent: 'center' }}>
        {selected ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: C.goldDark }} /> : null}
      </View>
      <View style={{ flex: 1 }}>
        <Txt style={{ fontSize: 13, fontWeight: '600' }}>{title}</Txt>
        {subtitle ? <Txt style={{ fontSize: 11, lineHeight: 16, color: ink(0.5), marginTop: 2 }}>{subtitle}</Txt> : null}
      </View>
    </Pressable>
  );
}

export function PillButton({ label, onPress, tone = 'gold', disabled }: { label: string; onPress: () => void; tone?: 'gold' | 'plain' | 'danger'; disabled?: boolean }) {
  const palette = {
    gold: { bg: gld(0.1), bd: C.gold, fg: C.goldDark },
    plain: { bg: '#fff', bd: roy(0.2), fg: C.royal },
    danger: { bg: 'rgba(184,87,122,0.08)', bd: 'rgba(184,87,122,0.4)', fg: C.blush },
  }[tone];
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={{ flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 999, borderWidth: 1, borderColor: palette.bd, backgroundColor: palette.bg, paddingVertical: 11, paddingHorizontal: 14, opacity: disabled ? 0.5 : 1 }}
    >
      <Txt style={{ fontSize: 12.5, fontWeight: '600', color: palette.fg, textAlign: 'center' }}>{label}</Txt>
    </Pressable>
  );
}

/* ------------------------------------------------------------------ */
/* One consent choice                                                  */
/* ------------------------------------------------------------------ */

function stateLine(s: ConsentState): string {
  if (s.wordingChanged) return 'The wording changed since you last chose. Please choose again.';
  if (!s.event) return 'You have not made a choice yet.';
  const e = s.event;
  if (s.status === 'active') return `You agreed on ${formatWhen(e.at)}.`;
  if (s.status === 'withdrawn') return `You withdrew on ${formatWhen(e.withdrawnAt ?? e.at)}.`;
  return `You said no on ${formatWhen(e.at)}.`;
}

/**
 * One consent, on its own card — never combined with another consent and never pre-ticked.
 *  * 'service' purposes use two plain buttons (Allow / Don't allow) because the customer is deciding about a specific use
 *  * 'optional' purposes use a switch that starts OFF
 * The exact wording that is stored with the choice is always on screen.
 */
export function ConsentCard({ purpose, onDone }: { purpose: ConsentPurpose; onDone: (message: string) => void }) {
  const { consentFor, setConsent, withdrawConsent, referencedConsents } = usePrivacy();
  const [showWording, setShowWording] = useState(false);
  const s = consentFor(purpose.id);
  const refs = referencedConsents(purpose.id);
  const active = s.status === 'active';
  const optional = purpose.kind === 'optional';
  const notInUse = purpose.id === 'ai_development' && !AI_DEVELOPMENT_USE_ACTIVE;

  const say = (r: { ok: boolean; message: string }) => onDone(r.message);
  const allow = () => say(setConsent(purpose.id, 'granted'));
  const decline = () => say(setConsent(purpose.id, 'declined'));
  const withdraw = () => {
    const r = withdrawConsent(purpose.id);
    onDone(r.ok ? `${r.message} ${purpose.ifDeclined}` : r.message);
  };

  return (
    <View style={[CARD, { gap: 10 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
        <View style={{ flex: 1, gap: 6 }}>
          <Txt style={{ fontSize: 14, fontWeight: '600' }}>{purpose.title}</Txt>
          <ConsentPill status={s.status} />
        </View>
        {optional ? <Toggle checked={active} onChange={() => (active ? withdraw() : allow())} label={purpose.title} /> : null}
      </View>

      <Txt style={{ fontSize: 12, lineHeight: 19, color: ink(0.62) }}>{purpose.purpose}</Txt>
      <Txt style={{ fontSize: 11, lineHeight: 17, color: ink(0.5) }}>
        <Txt style={{ fontSize: 11, fontWeight: '600', color: ink(0.6) }}>Who can see it: </Txt>
        {purpose.usedBy}
      </Txt>
      {notInUse ? (
        <Notice title="Not in use yet">CATTERFLY has not started using images for AI development. Your choice is recorded now so that nothing starts without it.</Notice>
      ) : null}

      <Txt style={{ fontSize: 11, color: s.status === 'pending' && s.wordingChanged ? C.blush : ink(0.5) }}>{stateLine(s)}</Txt>

      {!optional ? (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {active ? (
            <PillButton label="Withdraw consent" tone="danger" onPress={withdraw} />
          ) : (
            <>
              <PillButton label="Allow" onPress={allow} />
              <PillButton label="Don't allow" tone="plain" onPress={decline} />
            </>
          )}
        </View>
      ) : null}

      <Pressable onPress={() => setShowWording((v) => !v)} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Txt style={{ fontSize: 11.5, fontWeight: '600', color: C.goldDark }}>{showWording ? 'Hide' : 'Show'} exact wording ({purpose.version})</Txt>
        {showWording ? <ChevronUp size={14} color={C.goldDark} /> : <ChevronDown size={14} color={C.goldDark} />}
      </Pressable>
      {showWording ? (
        <View style={{ gap: 8 }}>
          <View style={{ padding: 12, borderRadius: 12, backgroundColor: '#F8F4EC' }}>
            <Txt style={{ fontSize: 11.5, lineHeight: 18, color: ink(0.7) }}>{purpose.wording}</Txt>
          </View>
          <Txt style={{ fontSize: 11, lineHeight: 17, color: ink(0.5) }}>
            <Txt style={{ fontSize: 11, fontWeight: '600', color: ink(0.6) }}>If you say no or withdraw: </Txt>
            {purpose.ifDeclined}
          </Txt>
        </View>
      ) : null}

      {refs.length > 0 ? (
        <View style={{ gap: 6, paddingTop: 4, borderTopWidth: 1, borderTopColor: gld(0.14) }}>
          <Txt style={{ fontSize: 11, fontWeight: '600', color: ink(0.6) }}>Choices about individual images</Txt>
          {refs.map((r) => (
            <View key={r.event?.referenceId} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Txt style={{ fontSize: 12, fontWeight: '500' }}>Image {r.event?.referenceId}</Txt>
                <Txt style={{ fontSize: 10.5, color: ink(0.5) }}>{stateLine(r)}</Txt>
              </View>
              {r.status === 'active' ? (
                <Pressable
                  onPress={() => {
                    const res = withdrawConsent(purpose.id, { referenceId: r.event?.referenceId });
                    onDone(res.message);
                  }}
                  accessibilityRole="button"
                  style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(184,87,122,0.4)' }}
                >
                  <Txt style={{ fontSize: 11, fontWeight: '600', color: C.blush }}>Withdraw</Txt>
                </Pressable>
              ) : (
                <ConsentPill status={r.status} />
              )}
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

/** Shown on every Privacy Centre screen until a customer is logged in (consents are recorded against the Customer ID). */
export function NeedLogin() {
  return (
    <View style={[CARD, { marginTop: 8 }]}>
      <Txt style={{ fontSize: 13, fontWeight: '600' }}>Please log in</Txt>
      <Txt style={{ fontSize: 12, lineHeight: 19, color: ink(0.6), marginTop: 4 }}>Your privacy choices and requests are recorded against your Customer ID, so you need to be logged in to use them.</Txt>
    </View>
  );
}