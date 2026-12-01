// LOCATION: src/components/paymentParts.tsx   (NEW FILE)
// Small shared pieces for the Payments screens: status pills (icon + text, never colour alone), method icons,
// the "handled securely by the gateway" note, demo-data note, confirm sheet, re-auth guard and date formatting.
import React, { useRef, useState, type ReactNode } from 'react';
import { Check, Clock, Coins, CreditCard, Info, Landmark, Lock, RotateCcw, Smartphone, Wallet, X } from 'lucide-react-native';
import { View } from 'react-native';
import { ReauthSheet } from './ReauthSheet';
import { useAuth } from '../contexts/AuthContext';
import { usePaymentsHub } from '../contexts/PaymentsHubContext';
import type { MethodKind, Refund, RefundStatus, TxnStatus } from '../lib/paymentGateway';
import { C, gld, ink, rgba, roy } from '../theme';
import { Button, Sheet, Spinner, Txt } from '../ui';

/* ---------------- status pills ---------------- */

const AMBER = '#92400e';
const RED = '#b91c1c';

type PillSpec = { label: string; fg: string; bg: string; Icon: typeof Check };

const TXN_PILL: Record<TxnStatus, PillSpec> = {
  success: { label: 'Successful', fg: '#047857', bg: rgba(C.emerald, 0.12), Icon: Check },
  pending: { label: 'Pending', fg: AMBER, bg: rgba('#d97706', 0.14), Icon: Clock },
  failed: { label: 'Failed', fg: RED, bg: rgba(C.red, 0.1), Icon: X },
  refunded: { label: 'Refunded', fg: C.royal, bg: roy(0.1), Icon: RotateCcw },
  partially_refunded: { label: 'Partly refunded', fg: C.royalLight, bg: roy(0.1), Icon: RotateCcw },
};

const REFUND_PILL: Record<RefundStatus, PillSpec> = {
  initiated: { label: 'Refund initiated', fg: AMBER, bg: rgba('#d97706', 0.14), Icon: Clock },
  processing: { label: 'Refund processing', fg: AMBER, bg: rgba('#d97706', 0.14), Icon: Clock },
  completed: { label: 'Refund completed', fg: '#047857', bg: rgba(C.emerald, 0.12), Icon: Check },
  failed: { label: 'Refund failed', fg: RED, bg: rgba(C.red, 0.1), Icon: X },
};

function Pill({ spec }: { spec: PillSpec }) {
  const { Icon } = spec;
  return (
    <View style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4, backgroundColor: spec.bg }}>
      <Icon size={11} color={spec.fg} strokeWidth={2.4} />
      <Txt style={{ fontSize: 11, fontWeight: '600', color: spec.fg }}>{spec.label}</Txt>
    </View>
  );
}

export const StatusPill = ({ status }: { status: TxnStatus }) => <Pill spec={TXN_PILL[status]} />;
export const RefundPill = ({ status }: { status: RefundStatus }) => <Pill spec={REFUND_PILL[status]} />;
export const statusLabel = (s: TxnStatus) => TXN_PILL[s].label;

/* ---------------- icons ---------------- */

export function MethodIcon({ kind, size = 16 }: { kind: MethodKind; size?: number }) {
  const Icon = kind === 'card' ? CreditCard : kind === 'upi' ? Smartphone : kind === 'wallet' ? Wallet : kind === 'credits' ? Coins : kind === 'netbanking' ? Landmark : CreditCard;
  return (
    <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: gld(0.14), alignItems: 'center', justifyContent: 'center' }}>
      <Icon size={size} color={C.goldDark} strokeWidth={1.6} />
    </View>
  );
}

/* ---------------- notes & states ---------------- */

export function SecureNote({ text }: { text?: string }) {
  const { config } = usePaymentsHub();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8, borderRadius: 14, backgroundColor: gld(0.1), padding: 12 }}>
      <Lock size={14} color={C.goldDark} style={{ marginTop: 2 }} />
      <Txt style={{ flex: 1, fontSize: 12, lineHeight: 18, color: ink(0.65) }}>
        {text ?? `Your card details are entered securely with ${config.gateway.displayName} and are never stored by CATTERFLY. We only keep a secure token, the card type and the last 4 digits.`}
      </Txt>
    </View>
  );
}

/** Shown only while the app runs on sample data (no payments backend configured). */
export function DemoNote() {
  const { isLive } = usePaymentsHub();
  if (isLive) return null;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 12, borderWidth: 1, borderStyle: 'dashed', borderColor: gld(0.6), paddingHorizontal: 12, paddingVertical: 8, marginBottom: 14 }}>
      <Info size={13} color={C.goldDark} />
      <Txt style={{ flex: 1, fontSize: 11, color: ink(0.6) }}>Demo mode — sample payment data. Connect your payments backend to show real transactions.</Txt>
    </View>
  );
}

export function InlineError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={{ borderRadius: 14, backgroundColor: rgba(C.red, 0.08), padding: 12, marginBottom: 14 }}>
      <Txt style={{ fontSize: 12.5, color: RED }}>{message}</Txt>
      {onRetry ? (
        <Txt onPress={onRetry} style={{ fontSize: 12.5, fontWeight: '600', color: RED, marginTop: 6, textDecorationLine: 'underline' }}>Try again</Txt>
      ) : null}
    </View>
  );
}

export function LoadingBlock() {
  return (
    <View style={{ paddingVertical: 48, alignItems: 'center' }}>
      <Spinner size={26} color={C.goldDark} track={gld(0.25)} />
    </View>
  );
}

export function EmptyState({ icon, title, body, children }: { icon: ReactNode; title: string; body?: string; children?: ReactNode }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 36, paddingHorizontal: 24 }}>
      <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: gld(0.14), alignItems: 'center', justifyContent: 'center' }}>{icon}</View>
      <Txt display style={{ fontSize: 16, fontWeight: '600', marginTop: 14, textAlign: 'center' }}>{title}</Txt>
      {body ? <Txt style={{ fontSize: 12.5, color: ink(0.5), marginTop: 6, textAlign: 'center', lineHeight: 19 }}>{body}</Txt> : null}
      {children ? <View style={{ marginTop: 18 }}>{children}</View> : null}
    </View>
  );
}

export function KeyValue({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 16, paddingVertical: 9 }}>
      <Txt style={{ fontSize: 12.5, color: ink(0.5) }}>{label}</Txt>
      <Txt mono={mono} selectable style={{ fontSize: 12.5, fontWeight: '500', flexShrink: 1, textAlign: 'right' }}>{value}</Txt>
    </View>
  );
}

/* ---------------- confirm sheet ---------------- */

export function ConfirmSheet({
  visible,
  title,
  message,
  confirmLabel,
  busy,
  onConfirm,
  onClose,
}: {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Sheet visible={visible} onClose={busy ? () => {} : onClose} scroll={false}>
      <Txt display style={{ fontSize: 18, fontWeight: '600' }}>{title}</Txt>
      <Txt style={{ fontSize: 13, color: ink(0.6), marginTop: 8, lineHeight: 20 }}>{message}</Txt>
      <View style={{ marginTop: 20, gap: 10 }}>
        <Button fullWidth variant="outline" color={C.blush} borderColor={rgba(C.blush, 0.5)} disabled={busy} onPress={onConfirm}>{busy ? 'Please wait…' : confirmLabel}</Button>
        <Button fullWidth variant="ghost" disabled={busy} onPress={onClose}>Cancel</Button>
      </View>
    </Sheet>
  );
}

/* ---------------- re-authentication for sensitive actions ---------------- */

/**
 * Adding / removing payment methods is a sensitive action: if the customer has not verified themselves recently
 * they get the usual OTP sheet first (components/ReauthSheet.tsx), then the action runs.
 *   const { run, sheet } = useSensitiveGuard();   …   onPress={() => run(doIt)}   …   {sheet}
 */
export function useSensitiveGuard() {
  const { needsReauth } = useAuth();
  const [open, setOpen] = useState(false);
  const pending = useRef<null | (() => void)>(null);

  const run = (fn: () => void) => {
    if (needsReauth()) {
      pending.current = fn;
      setOpen(true);
    } else fn();
  };

  const sheet = (
    <ReauthSheet
      visible={open}
      onSuccess={() => {
        setOpen(false);
        const fn = pending.current;
        pending.current = null;
        fn?.();
      }}
      onCancel={() => {
        setOpen(false);
        pending.current = null;
      }}
    />
  );
  return { run, sheet };
}

/* ---------------- dates ---------------- */

export function fmtDate(ms: number, withTime = false): string {
  const d = new Date(ms);
  try {
    const date = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    if (!withTime) return date;
    return `${date}, ${d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`;
  } catch {
    return d.toDateString();
  }
}

/* ---------------- refund block (used by Refund Details and the transaction page) ---------------- */

export function RefundBlock({ refund, title }: { refund: Refund; title?: string }) {
  const { fmt } = usePaymentsHub();
  const done = refund.status === 'completed';
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          {title ? <Txt numberOfLines={2} style={{ fontSize: 13.5, fontWeight: '600' }}>{title}</Txt> : null}
          <Txt display style={{ fontSize: 18, fontWeight: '600', marginTop: title ? 4 : 0 }}>{fmt(refund.amount, refund.currency)}</Txt>
        </View>
        <RefundPill status={refund.status} />
      </View>
      <View style={{ marginTop: 6 }}>
        <KeyValue label="Refunded to" value={refund.destination} />
        <KeyValue label="Initiated" value={fmtDate(refund.initiatedAt, true)} />
        {done && refund.completedAt ? <KeyValue label="Completed" value={fmtDate(refund.completedAt, true)} /> : null}
        {!done && refund.status !== 'failed' && refund.expectedBy ? <KeyValue label="Expected by" value={fmtDate(refund.expectedBy)} /> : null}
        {refund.reason ? <KeyValue label="Reason" value={refund.reason} /> : null}
        {refund.referenceNo ? <KeyValue label="Bank reference" value={refund.referenceNo} mono /> : null}
      </View>
      {refund.status === 'failed' ? (
        <Txt style={{ fontSize: 12, color: RED, marginTop: 4 }}>This refund could not be completed. Please contact support and we'll sort it out.</Txt>
      ) : null}
    </View>
  );
}