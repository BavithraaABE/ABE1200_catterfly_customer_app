// LOCATION: src/components/MeasurementConfirmSheet.tsx   (REPLACE the existing file)
// CHANGE (Measurement Profile requirements): the review sheet also shows source, latest update date, version and status before the customer confirms.
// EARLIER: an older "General" measurement can now be confirmed (it used to show a warning with Confirm disabled,
//         which stopped the order for customers whose only saved measurement was the general one).
import React from 'react';
import { Check, ShieldCheck, X } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { fieldsByGarment, garmentInfo, legacyFields } from '../data/measurementFields';
import type { Measurement } from '../types';
import { C, gld, ink, roy } from '../theme';
import { Badge, Button, Sheet, Txt } from '../ui';
import { formatUpdated, sourceLabel, statusLabel } from '../lib/measurementSource';

/**
 * Shown while booking an order: the customer reviews a saved measurement,
 * category by category, and must confirm it before it is used for the order.
 */
export function MeasurementConfirmSheet({
  measurement,
  onConfirm,
  onClose,
}: {
  measurement: Measurement;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const garment = measurement.garment;
  const fields = garment ? fieldsByGarment[garment] : legacyFields;
  const filled = fields.filter((f) => (measurement.values[f.key] ?? 0) > 0);

  return (
    <Sheet visible onClose={onClose} maxHeight={0.9}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
        <View style={{ flex: 1 }}>
          <Txt display style={{ fontSize: 18, fontWeight: '600' }}>Confirm your measurements</Txt>
          <Txt style={{ fontSize: 12, color: ink(0.5), marginTop: 4, lineHeight: 18 }}>
            Please check these before we use them for your order.
          </Txt>
        </View>
        <Pressable onPress={onClose} accessibilityLabel="Close" style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: roy(0.05), alignItems: 'center', justifyContent: 'center' }}>
          <X size={15} color={ink(0.5)} />
        </Pressable>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        {garment && <Badge tone="gold">{garmentInfo[garment].title}</Badge>}
        <Txt style={{ fontSize: 14, fontWeight: '600', flex: 1 }} numberOfLines={1}>{measurement.name}</Txt>
      </View>

      <View style={{ gap: 5, marginBottom: 12 }}>
        {([['Source', sourceLabel(measurement.source)], ['Last updated', formatUpdated(measurement)], ['Version', `v${measurement.version ?? 1}${measurement.history?.length ? ` (${measurement.history.length} earlier)` : ''}`], ['Status', statusLabel(measurement)]] as const).map(([label, value]) => (
          <View key={label} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
            <Txt style={{ fontSize: 11.5, color: ink(0.5) }}>{label}</Txt>
            <Txt style={{ fontSize: 11.5, fontWeight: '600', flex: 1, textAlign: 'right' }}>{value}</Txt>
          </View>
        ))}
      </View>

      <View style={{ borderRadius: 16, borderWidth: 1, borderColor: gld(0.25), overflow: 'hidden' }}>
        {filled.map((f, i) => (
          <View key={f.key} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 10, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: roy(0.05), backgroundColor: i % 2 === 1 ? 'rgba(253,246,236,0.6)' : '#fff' }}>
            <Txt style={{ fontSize: 13, color: ink(0.7) }}>{f.shortLabel}</Txt>
            <Txt style={{ fontSize: 13, fontWeight: '600' }}>
              {measurement.values[f.key]} <Txt style={{ color: ink(0.4), fontWeight: '400' }}>{f.unit}</Txt>
            </Txt>
          </View>
        ))}
      </View>
      {!garment && (
        <Txt style={{ marginTop: 10, fontSize: 12, color: C.goldDark, lineHeight: 18 }}>
          This is an older general-size measurement. For the most accurate fit you can add a Top, Chudi / Salwar, Blouse or Bottom Wear measurement instead.
        </Txt>
      )}

      <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
        <ShieldCheck size={14} color={C.goldDark} style={{ marginTop: 2 }} />
        <Txt style={{ flex: 1, fontSize: 11, color: ink(0.5), lineHeight: 17 }}>
          Your tailor will cut to exactly these numbers (with 0.5" ease). You can edit them any time from Profile → Customer Preferences.
        </Txt>
      </View>

      <View style={{ flexDirection: 'row', gap: 12, marginTop: 20 }}>
        <View style={{ flex: 1 }}>
          <Button variant="outline" fullWidth onPress={onClose}>Not now</Button>
        </View>
        <View style={{ flex: 1.4 }}>
          <Button fullWidth onPress={onConfirm}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Check size={15} color={C.royalDark} />
              <Txt style={{ fontSize: 14, fontWeight: '600' }}>Confirm &amp; use</Txt>
            </View>
          </Button>
        </View>
      </View>
    </Sheet>
  );
}