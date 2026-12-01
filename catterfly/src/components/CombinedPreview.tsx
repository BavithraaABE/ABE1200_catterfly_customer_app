// LOCATION: src/components/CombinedPreview.tsx   (NEW file)
// Pieces of the "combined garment preview" shown after the customer has picked every design component:
//   * PreviewComposition  — what the preview is made of: Material · Neck (+ back neck) · Sleeve · Top / Kurti · Bottom, each with "Change"
//   * PreviewAllowance    — design previews left for this order (follows the Essentials / Signature plan + Admin-configured limits)
//   * PreviewDisclaimer   — the preview is a visual design reference, not a guarantee of the exact finished garment
//   * PreviewActions      — Save this combination · Confirm final design / Edit design
//   * SavedCombinationsList — re-apply a saved combination
// Uses the existing OptionCard data (CustomOption) and CatalogImage — nothing is duplicated.
import React from 'react';
import { Pressable, View } from 'react-native';
import { Bookmark, BookmarkCheck, Check, Info, Lock, Pencil, Trash2 } from 'lucide-react-native';
import { displayLabel, type CustomOption } from '../data/customize';
import { CatalogImage } from './catalog';
import type { SavedCombination } from '../lib/savedCombinations';
import { C, gld, ink, roy } from '../theme';
import { Button, Card, Txt } from '../ui';

export const PREVIEW_DISCLAIMER =
  'This preview is a visual design reference only. It is not a guarantee of the exact finished garment — final stitching, fabric drape, colour and fit may vary slightly.';

export interface CompositionRow {
  key: 'material' | 'neck' | 'back' | 'sleeve' | 'top' | 'bottom';
  label: string;
  value: string;
  image?: string;
  /** the customisation step to open for "Change" (undefined = fixed, e.g. the chudi the customer started from) */
  stepKey?: string;
}

/** Turns the customer's step selections into the five design components (+ back neck when chosen). */
export function buildComposition(selections: Record<string, CustomOption>, fixedMaterial?: { label: string; image?: string } | null): CompositionRow[] {
  const val = (o?: CustomOption) => (o ? displayLabel(o) : '—');
  const fab = selections['fabric'];
  const rows: CompositionRow[] = [
    { key: 'material', label: 'Material', value: fab ? val(fab) : fixedMaterial?.label ?? '—', image: fab?.image ?? fixedMaterial?.image, stepKey: fab || !fixedMaterial ? 'fabric' : undefined },
    { key: 'neck', label: 'Neck design', value: val(selections['neckline']), image: selections['neckline']?.image, stepKey: 'neckline' },
  ];
  if (selections['back']) rows.push({ key: 'back', label: 'Back neck', value: val(selections['back']), image: selections['back'].image, stepKey: 'back' });
  rows.push(
    { key: 'sleeve', label: 'Sleeve design', value: val(selections['sleeve']), image: selections['sleeve']?.image, stepKey: 'sleeve' },
    { key: 'top', label: 'Top / Kurti design', value: val(selections['silhouette']), image: selections['silhouette']?.image, stepKey: 'silhouette' },
    { key: 'bottom', label: 'Bottom design', value: val(selections['bottom']), image: selections['bottom']?.image, stepKey: 'bottom' },
  );
  return rows;
}

export function PreviewComposition({ rows, locked, onChange }: { rows: CompositionRow[]; locked?: boolean; onChange: (stepKey: string) => void }) {
  return (
    <Card style={{ borderRadius: 18, paddingHorizontal: 14, paddingVertical: 12, gap: 2 }}>
      <Txt style={{ fontSize: 13, fontWeight: '700', color: C.royal, marginBottom: 6 }}>Your combined design</Txt>
      {rows.map((row, i) => (
        <View key={row.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 7, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: roy(0.07) }}>
          <View style={{ width: 38, height: 38, borderRadius: 10, overflow: 'hidden', backgroundColor: roy(0.05), alignItems: 'center', justifyContent: 'center' }}>
            {row.image ? <CatalogImage image={row.image} alt={row.value} fit="cover" style={{ width: '100%', height: '100%' }} /> : null}
          </View>
          <View style={{ flex: 1 }}>
            <Txt style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: 0.5, color: ink(0.45), fontWeight: '600' }}>{row.label}</Txt>
            <Txt numberOfLines={1} style={{ fontSize: 13, fontWeight: '700' }}>{row.value}</Txt>
          </View>
          {row.stepKey && !locked ? (
            <Pressable onPress={() => onChange(row.stepKey!)} accessibilityLabel={`Change ${row.label}`} hitSlop={6} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 999, borderWidth: 1, borderColor: gld(0.4), backgroundColor: '#fff', paddingHorizontal: 10, paddingVertical: 6 }}>
              <Pencil size={11} color={C.royal} />
              <Txt style={{ fontSize: 11, fontWeight: '600', color: C.royal }}>Change</Txt>
            </Pressable>
          ) : null}
        </View>
      ))}
      <Txt style={{ fontSize: 10.5, color: ink(0.5), lineHeight: 15, marginTop: 6 }}>
        Changing a selection clears this preview — you can then generate a new one while previews remain in your allowance.
      </Txt>
    </Card>
  );
}

export function PreviewAllowance({ left, limit, planName }: { left: number; limit: number; planName: string }) {
  const none = left <= 0;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 12, backgroundColor: none ? 'rgba(239,68,68,0.08)' : gld(0.1), borderWidth: 1, borderColor: none ? 'rgba(239,68,68,0.3)' : gld(0.35), paddingHorizontal: 12, paddingVertical: 9 }}>
      <Info size={14} color={none ? C.red : C.goldDark} />
      <Txt style={{ flex: 1, fontSize: 11.5, color: ink(0.7), lineHeight: 16 }}>
        <Txt style={{ fontWeight: '700', color: none ? C.red : C.royal, fontSize: 11.5 }}>{left} of {limit} design previews left</Txt> for this order · {planName} plan
        {none ? '. No more previews can be generated for this order.' : '.'}
      </Txt>
    </View>
  );
}

export function PreviewDisclaimer() {
  return (
    <View style={{ flexDirection: 'row', gap: 8, borderRadius: 12, backgroundColor: '#fffbeb', borderWidth: 1, borderColor: gld(0.45), padding: 11 }}>
      <Info size={14} color={C.goldDark} style={{ marginTop: 1 }} />
      <Txt style={{ flex: 1, fontSize: 11, color: ink(0.65), lineHeight: 16 }}>{PREVIEW_DISCLAIMER}</Txt>
    </View>
  );
}

export function PreviewActions({
  generating,
  saved,
  confirmed,
  confirming,
  onSave,
  onConfirm,
  onUnconfirm,
}: {
  generating: boolean;
  saved: boolean;
  confirmed: boolean;
  confirming?: boolean;
  onSave: () => void;
  onConfirm: () => void;
  onUnconfirm: () => void;
}) {
  return (
    <View style={{ gap: 10 }}>
      {confirmed && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 12, backgroundColor: 'rgba(22,163,74,0.09)', borderWidth: 1, borderColor: 'rgba(22,163,74,0.35)', padding: 11 }}>
          <Lock size={14} color="#15803d" />
          <Txt style={{ flex: 1, fontSize: 11.5, color: '#166534', lineHeight: 16 }}>Final design confirmed. You can now order it or add it to your cart.</Txt>
        </View>
      )}
      <Button variant="outline" fullWidth disabled={generating} onPress={onSave}>
        {saved ? <BookmarkCheck size={15} color={C.royal} /> : <Bookmark size={15} color={C.royal} />}
        <Txt style={{ color: C.royal, fontSize: 15, fontWeight: '500' }}>{saved ? 'Combination saved' : 'Save this combination'}</Txt>
      </Button>
      {confirmed ? (
        <Button variant="outline" fullWidth onPress={onUnconfirm}>
          <Pencil size={15} color={C.royal} />
          <Txt style={{ color: C.royal, fontSize: 15, fontWeight: '500' }}>Edit design</Txt>
        </Button>
      ) : (
        <Button fullWidth disabled={generating || confirming} onPress={onConfirm}>
          <Check size={16} color={C.royalDark} />
          <Txt style={{ fontSize: 15, fontWeight: '700' }}>{confirming ? 'Confirming…' : 'Confirm final design'}</Txt>
        </Button>
      )}
    </View>
  );
}

export function SavedCombinationsList({ list, onApply, onRemove }: { list: SavedCombination[]; onApply: (c: SavedCombination) => void; onRemove: (id: string) => void }) {
  if (list.length === 0) return null;
  return (
    <Card style={{ borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12, gap: 4 }}>
      <Txt style={{ fontSize: 13, fontWeight: '700', color: C.royal, marginBottom: 4 }}>Your saved combinations</Txt>
      {list.slice(0, 4).map((c) => (
        <View key={c.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }}>
          <View style={{ flex: 1 }}>
            <Txt numberOfLines={1} style={{ fontSize: 12.5, fontWeight: '600' }}>{c.name}</Txt>
            <Txt numberOfLines={1} style={{ fontSize: 10.5, color: ink(0.5) }}>{c.items.map((i) => i.value).join(' · ')}</Txt>
          </View>
          <Pressable onPress={() => onApply(c)} hitSlop={6} style={{ borderRadius: 999, borderWidth: 1, borderColor: gld(0.45), paddingHorizontal: 11, paddingVertical: 6, backgroundColor: '#fff' }}>
            <Txt style={{ fontSize: 11, fontWeight: '700', color: C.royal }}>Use</Txt>
          </Pressable>
          <Pressable onPress={() => onRemove(c.id)} accessibilityLabel="Delete saved combination" hitSlop={8}>
            <Trash2 size={14} color={ink(0.45)} />
          </Pressable>
        </View>
      ))}
    </Card>
  );
}