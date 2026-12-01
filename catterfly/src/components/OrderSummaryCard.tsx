// LOCATION: src/components/OrderSummaryCard.tsx   (REPLACE the existing file)
// CHANGE: material-only orders show the Measurements row as muted "Not applicable".
// LOCATION: src/components/OrderSummaryCard.tsx   (NEW file)
// The grouped "final order summary" shown in the Cart before the customer goes to payment.
import React, { type ReactNode } from 'react';
import { View } from 'react-native';
import { Card, Txt } from '../ui';
import { C, ink, roy } from '../theme';
import { rupee, useSummaryText, type OrderSummary } from '../lib/orderSummary';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ paddingTop: 12, marginTop: 12, borderTopWidth: 1, borderTopColor: roy(0.08) }}>
      <Txt style={{ fontSize: 11, fontWeight: '700', color: C.goldDark, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 6 }}>{title}</Txt>
      <View style={{ gap: 6 }}>{children}</View>
    </View>
  );
}

function Row({ label, value, tone, mono }: { label: string; value: string; tone?: 'ok' | 'warn' | 'muted'; mono?: boolean }) {
  const color = tone === 'ok' ? C.emerald : tone === 'warn' ? C.goldDark : ink(0.85);
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
      <Txt style={{ fontSize: 13, color: ink(0.55), flexShrink: 0 }}>{label}</Txt>
      <Txt mono={mono} style={{ fontSize: 13, fontWeight: '600', color, flex: 1, textAlign: 'right' }}>{value}</Txt>
    </View>
  );
}

export function OrderSummaryCard({ s }: { s: OrderSummary }) {
  const x = useSummaryText();
  const charge = (n: number) => (n > 0 ? rupee(n) : x('included'));
  const measureTone = s.measurementKind === 'pending' ? 'warn' : s.measurementKind === 'none' ? 'muted' : 'ok';

  return (
    <Card>
      <Txt display style={{ fontSize: 17, fontWeight: '600' }}>{x('summaryTitle')}</Txt>

      <Section title={x('design')}>
        <Row label={x('designId')} value={s.designId} mono />
        <Row label={x('garment')} value={s.garment} />
        <Row label={x('designPrice')} value={rupee(s.unitPrice)} />
      </Section>

      <Section title={x('material')}>
        {s.material ? (
          <>
            {s.material.id ? <Row label={x('materialId')} value={s.material.id} mono /> : null}
            <Row label={x('materialName')} value={s.material.name} />
            <Row label={x('qtyPrice')} value={`${x('qty')} ${s.quantity}${s.material.rate ? ` · ${s.material.rate}` : ''}`} />
          </>
        ) : (
          <Row label={x('materialName')} value={x('fabricIncluded')} />
        )}
      </Section>

      <Section title={x('measurements')}>
        <Row label={x('measurements')} value={s.measurementLabel} tone={measureTone} />
      </Section>

      <Section title={x('stitching')}>
        <Row label={x('stitchingCharge')} value={charge(s.stitching)} tone={s.stitching > 0 ? undefined : 'ok'} />
      </Section>

      <Section title={x('repVisit')}>
        {s.repVisit ? (
          <>
            <Row label={x('visitSlot')} value={`${s.repVisit.date} · ${s.repVisit.slot}`} />
            {s.repVisit.awaitingApproval && <Row label="" value={x('awaiting')} tone="warn" />}
            <Row label={x('repVisit')} value={s.repVisitCharge > 0 ? rupee(s.repVisitCharge) : x('free')} tone={s.repVisitCharge > 0 ? undefined : 'ok'} />
          </>
        ) : (
          <Row label={x('repVisit')} value={x('notApplicable')} tone="muted" />
        )}
      </Section>

      <Section title={x('delivery')}>
        <Row label={x('deliveryCharge')} value={s.delivery > 0 ? rupee(s.delivery) : x('free')} tone={s.delivery > 0 ? undefined : 'ok'} />
      </Section>

      <View style={{ marginTop: 14, paddingTop: 12, borderTopWidth: 1.5, borderTopColor: roy(0.2), flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Txt style={{ fontSize: 15, fontWeight: '700' }}>{x('total')}</Txt>
        <Txt display style={{ fontSize: 20, fontWeight: '700', color: C.royal }}>{rupee(s.total)}</Txt>
      </View>
    </Card>
  );
}