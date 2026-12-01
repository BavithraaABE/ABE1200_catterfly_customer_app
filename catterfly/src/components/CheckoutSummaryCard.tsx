// LOCATION: src/components/CheckoutSummaryCard.tsx   (REPLACE the existing file)
// CHANGE: the old "Charges & savings" section + total row are replaced by the new Price Summary (components/PriceSummaryCard.tsx), shown last in the card.
// NEEDS: src/lib/priceSummary.ts (new), src/components/PriceSummaryCard.tsx (new).
// The ONE consolidated order summary shown on the Checkout screen (replaces the old "Payment Breakdown" block, which is now a section of this card).
// It only DISPLAYS a CheckoutOrderSummary built by lib/checkoutSummary.ts — the same object that is saved on the order when payment succeeds.
import React, { type ReactNode } from 'react';
import { Image, ScrollView, View } from 'react-native';
import { Card, Txt } from '../ui';
import { C, gld, ink, roy } from '../theme';
import { rupee } from '../lib/orderSummary';
import { PriceSummaryBody } from './PriceSummaryCard'; // NEW: itemised Price Summary
import type { CheckoutOrderSummary, MeasurementAssistMethod } from '../types';
import type { SummaryIssue } from '../lib/checkoutSummary';

type Tone = 'ok' | 'warn' | 'muted';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ paddingTop: 12, marginTop: 12, borderTopWidth: 1, borderTopColor: roy(0.08) }}>
      <Txt style={{ fontSize: 11, fontWeight: '700', color: C.goldDark, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 6 }}>{title}</Txt>
      <View style={{ gap: 6 }}>{children}</View>
    </View>
  );
}

function Row({ label, value, tone, mono, bold }: { label: string; value: string; tone?: Tone; mono?: boolean; bold?: boolean }) {
  const color = tone === 'ok' ? C.emerald : tone === 'warn' ? C.goldDark : tone === 'muted' ? ink(0.45) : ink(0.85);
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
      <Txt style={{ fontSize: 13, color: ink(0.55), flexShrink: 0 }}>{label}</Txt>
      <Txt mono={mono} style={{ fontSize: 13, fontWeight: bold ? '700' : '600', color, flex: 1, textAlign: 'right' }}>{value}</Txt>
    </View>
  );
}

const METHOD_LABEL: Record<MeasurementAssistMethod, string> = {
  none: 'Not applicable (material only)',
  self: 'Self-entered measurements',
  representative: 'Representative visit',
  video_call: 'Video-call assistance',
};

const fmtWhen = (iso?: string) => (iso ? new Date(iso).toLocaleString('en-IN') : '—');
const statusText = (s: string) => (s === 'approved' ? 'Approved' : s === 'rejected' ? 'Not accepted' : 'Awaiting approval');

export function CheckoutSummaryCard({ summary: s, issues }: { summary: CheckoutOrderSummary; issues: SummaryIssue[] }) {
  const item = s.items[0];
  const materialOnly = s.orderType === 'material_only';

  return (
    <Card>
      <Txt display style={{ fontSize: 17, fontWeight: '600' }}>Order Summary</Txt>

      {/* things that must be fixed (red) or are worth knowing (gold) */}
      {issues.length > 0 && (
        <View style={{ marginTop: 10, gap: 6 }}>
          {issues.map((i) => (
            <View key={i.key} style={{ borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, backgroundColor: i.blocking ? '#fef2f2' : gld(0.14) }}>
              <Txt style={{ fontSize: 12, fontWeight: '600', color: i.blocking ? '#b91c1c' : C.goldDark }}>{i.message}</Txt>
            </View>
          ))}
        </View>
      )}

      <Section title="Customer & cart">
        <Row label="Customer ID" value={s.customerId || '—'} mono />
        <Row label="Cart ID" value={s.cartId || '—'} mono />
        <Row label="Order type" value={materialOnly ? 'Material only' : 'Material + stitching'} />
      </Section>

      <Section title="Product">
        <Txt numberOfLines={2} style={{ fontSize: 14, fontWeight: '700' }}>{item?.designName}</Txt>
        <Row label="Design ID" value={item?.designId ?? '—'} mono />
        {item?.garment ? <Row label="Garment" value={item.garment} /> : null}
        <Row label={item && item.materialIds.length > 1 ? 'Material IDs' : 'Material ID'} value={item?.materialIds.length ? item.materialIds.join(', ') : 'Fabric included in design'} mono={!!item?.materialIds.length} tone={item?.materialIds.length ? undefined : 'muted'} />
        <Row label="Quantity × price" value={`${item?.quantity ?? 1} × ${rupee(item?.unitPrice ?? 0)}`} />
        <Row label="Item amount" value={rupee(item?.lineAmount ?? 0)} bold />
      </Section>

      <Section title="Measurements">
        <Row label="Method" value={METHOD_LABEL[s.measurement.method]} tone={materialOnly ? 'muted' : undefined} />
        {s.measurement.profileName ? <Row label="Profile" value={`${s.measurement.profileName} · v${s.measurement.profileVersion ?? 1}`} /> : null}
        {s.measurement.snapshot ? (
          <>
            <Row label="Confirmed on" value={fmtWhen(s.measurement.snapshot.confirmedAt)} tone="ok" />
            <Row label="Saved with order" value={`${Object.keys(s.measurement.snapshot.values).length} measurements (fixed copy)`} tone="ok" />
          </>
        ) : null}
        {s.representativeBooking ? (
          <>
            <Row label="Representative visit" value={`${s.representativeBooking.date} · ${s.representativeBooking.timeSlot}`} />
            <Row label="Booking ID" value={s.representativeBooking.bookingId} mono />
            <Row label="Visit status" value={statusText(s.representativeBooking.status)} tone={s.representativeBooking.status === 'approved' ? 'ok' : 'warn'} />
          </>
        ) : null}
        {s.videoAssistance ? (
          <>
            <Row label="Video ticket" value={s.videoAssistance.ticketId} mono />
            <Row
              label="Call slot"
              value={s.videoAssistance.scheduledDate ? `${s.videoAssistance.scheduledDate} · ${s.videoAssistance.scheduledSlot ?? ''}` : `${s.videoAssistance.preferredDate ?? '—'} · ${s.videoAssistance.preferredSlot ?? ''} (requested)`}
            />
            <Row label="Ticket status" value={statusText(s.videoAssistance.status)} tone={s.videoAssistance.status === 'approved' ? 'ok' : 'warn'} />
          </>
        ) : null}
      </Section>

      {!materialOnly && (
        <Section title="Design choices">
          <Row label="Selected design IDs" value={s.design.selectedDesignIds.join(', ') || '—'} mono />
          {s.design.references.length > 0 ? (
            <>
              <Row label="Uploaded references" value={`${s.design.references.length} image${s.design.references.length > 1 ? 's' : ''}`} />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
                {s.design.references.map((r) => (
                  <View key={r.id} style={{ width: 62 }}>
                    <Image source={{ uri: r.uri }} style={{ width: 62, height: 62, borderRadius: 8, backgroundColor: roy(0.06) }} />
                    <Txt numberOfLines={1} style={{ fontSize: 9.5, color: ink(0.5), marginTop: 2 }}>{r.category}</Txt>
                  </View>
                ))}
              </ScrollView>
              {s.design.reviewStatus === 'pending_review' ? <Row label="" value="CATTERFLY will review your uploads" tone="warn" /> : null}
            </>
          ) : null}
        </Section>
      )}

      {s.stitchingInstructions.length > 0 && (
        <Section title="Your stitching instructions">
          {s.stitchingInstructions.map((n, idx) => (
            <View key={`${n.source}-${idx}`}>
              <Txt style={{ fontSize: 11, color: ink(0.5) }}>{n.source}</Txt>
              <Txt style={{ fontSize: 13, color: ink(0.85), lineHeight: 18 }}>{n.text}</Txt>
            </View>
          ))}
        </Section>
      )}

      <Section title="Delivery address">
        {s.deliveryAddress ? (
          <>
            <Row label={s.deliveryAddress.label} value={s.deliveryAddress.line} />
            {s.deliveryAddress.instructions ? <Row label="Note" value={s.deliveryAddress.instructions} tone="muted" /> : null}
          </>
        ) : (
          <Row label="Address" value="Not chosen yet" tone="warn" />
        )}
      </Section>

      <Section title="Membership benefits">
        <Row label="Level" value={s.membership.tier} />
        <Row label="CATTERFLY plan" value={s.membership.plan === 'signature' ? 'Signature' : 'Essentials'} />
        <Row label="Free delivery" value={s.membership.freeDelivery ? 'Yes' : 'No'} tone={s.membership.freeDelivery ? 'ok' : 'muted'} />
        {s.membership.priorityTailoring ? <Row label="Priority tailoring" value="Yes" tone="ok" /> : null}
        {s.membership.priorityRepresentative && !materialOnly ? <Row label="Priority representative" value="Yes" tone="ok" /> : null}
        <Row label="Reward points to earn" value={`${s.membership.pointsToEarn}${s.membership.pointsMultiplier > 1 ? ` (×${s.membership.pointsMultiplier} bonus)` : ''}`} tone={s.membership.pointsToEarn > 0 ? 'ok' : 'muted'} />
      </Section>

      <Section title="Payment">
        <Row label="Method" value={s.payment.method} />
        {s.payment.instrument ? <Row label="Using" value={s.payment.instrument} /> : null}
        {s.payment.creditsUsed > 0 ? <Row label="Paid from credits" value={rupee(s.payment.creditsUsed)} /> : null}
        <Row label="Status" value={s.payment.status === 'paid' ? 'Paid' : 'Pays on confirmation'} tone={s.payment.status === 'paid' ? 'ok' : 'muted'} />
      </Section>

      {/* ---- Price Summary: material · stitching · additional design · service · delivery · discounts · taxes · final payable ---- */}
      <Section title="Price summary">
        <PriceSummaryBody summary={s} />
      </Section>
    </Card>
  );
}