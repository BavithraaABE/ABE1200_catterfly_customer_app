// LOCATION: src/components/PriceSummaryCard.tsx   (NEW file)
// "Price Summary": every cost component on its own row, then discounts, taxes and the final payable amount.
// Used inside CheckoutSummaryCard (Checkout screen). It can also be dropped on its own anywhere you have a CheckoutOrderSummary:
//   <PriceSummaryCard summary={order.checkoutSummary} />
import React from 'react';
import { View } from 'react-native';
import { Card, Txt } from '../ui';
import { C, ink, roy } from '../theme';
import { rupee } from '../lib/orderSummary';
import { buildPriceSummary, type PriceLine } from '../lib/priceSummary';
import type { CheckoutOrderSummary } from '../types';

const toneColor = (t: PriceLine['tone']) => (t === 'ok' ? C.emerald : t === 'warn' ? C.goldDark : t === 'muted' ? ink(0.45) : ink(0.85));

function Line({ line }: { line: PriceLine }) {
  const color = toneColor(line.tone);
  const value = line.amount !== undefined && !line.text
    ? `${line.negative ? '-' : ''}${rupee(line.amount)}`
    : line.text ?? '';
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
      <View style={{ flex: 1 }}>
        <Txt style={{ fontSize: 13, color: ink(0.6) }}>{line.label}</Txt>
        {line.note ? <Txt style={{ fontSize: 10.5, color: ink(0.42), marginTop: 1 }}>{line.note}</Txt> : null}
      </View>
      <Txt style={{ fontSize: 13, fontWeight: '600', color, textAlign: 'right', flexShrink: 1 }}>{value}</Txt>
    </View>
  );
}

function Divider({ strong }: { strong?: boolean }) {
  return <View style={{ height: strong ? 1.5 : 1, backgroundColor: roy(strong ? 0.2 : 0.08), marginVertical: 2 }} />;
}

function TotalRow({ label, value, big }: { label: string; value: number; big?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <Txt style={{ fontSize: big ? 15 : 13, fontWeight: '700' }}>{label}</Txt>
      {big
        ? <Txt display style={{ fontSize: 20, fontWeight: '700', color: C.royal }}>{rupee(value)}</Txt>
        : <Txt style={{ fontSize: 13, fontWeight: '700', color: ink(0.85) }}>{rupee(value)}</Txt>}
    </View>
  );
}

/** The rows only (no Card) — used inside CheckoutSummaryCard. */
export function PriceSummaryBody({ summary }: { summary: CheckoutOrderSummary }) {
  const p = buildPriceSummary(summary);
  return (
    <View style={{ gap: 8 }}>
      {p.charges.map((l) => <Line key={l.key} line={l} />)}

      <Divider />
      <TotalRow label="Subtotal" value={p.subtotal} />

      {p.discounts.map((l) => <Line key={l.key} line={l} />)}
      <Line line={p.tax} />
      {p.credits ? <Line line={p.credits} /> : null}

      <Divider strong />
      <TotalRow label={p.finalLabel} value={p.finalPayable} big />
      {p.discountTotal + (p.credits?.amount ?? 0) > 0 ? (
        <Txt style={{ fontSize: 11.5, fontWeight: '600', color: C.emerald, textAlign: 'right' }}>
          {`You save ${rupee(p.discountTotal + (p.credits?.amount ?? 0))}`}
        </Txt>
      ) : null}
    </View>
  );
}

/** Stand-alone card version. */
export function PriceSummaryCard({ summary }: { summary: CheckoutOrderSummary }) {
  return (
    <Card>
      <Txt display style={{ fontSize: 17, fontWeight: '600', marginBottom: 10 }}>Price Summary</Txt>
      <PriceSummaryBody summary={summary} />
    </Card>
  );
}

export default PriceSummaryCard;