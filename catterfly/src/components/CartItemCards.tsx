// LOCATION: src/components/CartItemCards.tsx   (NEW file)
// CHANGE (criterion 16 · per-item measurement): the Measurement row shows the profile confirmed for THIS item (name + version) and warns when it has changed since.
// The two kinds of line in the unified cart:
//   MaterialCartCard — material only: image, Material ID, name, quantity, price, availability, edit / remove
//   StitchCartCard   — Material + Stitching: material image + ID, garment, measurement profile + status, neck / sleeve / top / bottom,
//                      uploaded references, tailoring + additional charges, Edit customisation / Remove
// Every line carries its own details; nothing here reads another line.
import React from 'react';
import { Image, Pressable, View } from 'react-native';
import { Minus, Pencil, Plus, Scissors, Trash2 } from 'lucide-react-native';
import type { CartItem } from '../types';
import { CatalogImage } from './catalog';
import { useCart } from '../contexts/CartContext';
import { useMaterials } from '../contexts/MaterialContext';
import { useMeasurement } from '../contexts/MeasurementContext';
import { availabilityOf } from '../lib/materialCatalogue';
import { additionalCharge, isCatalogueChudi, tailoringCharge } from '../lib/cartItems';
import { chudiMaterialId } from '../lib/designLabel';
import { PRICING, rupee } from '../lib/orderSummary';
import { STUDIO_CATEGORIES } from '../data/designStudio';
import { C, gld, ink, roy } from '../theme';
import { Card, Txt } from '../ui';

const Chip = ({ text, tone }: { text: string; tone: 'royal' | 'gold' }) => (
  <View style={{ alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3, backgroundColor: tone === 'gold' ? gld(0.18) : roy(0.08) }}>
    <Txt style={{ fontSize: 9.5, fontWeight: '800', letterSpacing: 0.5, color: tone === 'gold' ? C.goldDark : C.royal }}>{text}</Txt>
  </View>
);

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <View style={{ flexDirection: 'row', gap: 10, paddingVertical: 5 }}>
    <Txt style={{ width: 104, fontSize: 11, color: ink(0.5) }}>{label}</Txt>
    <View style={{ flex: 1 }}>{children}</View>
  </View>
);

const Thumb = ({ image, size = 30 }: { image?: string; size?: number }) => (
  <View style={{ width: size, height: size, borderRadius: 8, overflow: 'hidden', backgroundColor: roy(0.06) }}>
    {image ? <CatalogImage image={image} fit="cover" style={{ width: '100%', height: '100%' }} /> : null}
  </View>
);

function QuantityStepper({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 999, borderWidth: 1, borderColor: roy(0.15), paddingHorizontal: 8, paddingVertical: 4 }}>
      <Pressable onPress={() => onChange(value - 1)} accessibilityLabel="Decrease quantity" style={{ width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' }}><Minus size={12} color={ink(0.6)} /></Pressable>
      <Txt style={{ fontSize: 12, fontWeight: '700', width: 16, textAlign: 'center' }}>{value}</Txt>
      <Pressable onPress={() => onChange(value + 1)} accessibilityLabel="Increase quantity" style={{ width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' }}><Plus size={12} color={ink(0.6)} /></Pressable>
    </View>
  );
}

/* ---------------- 9.1  Material only ---------------- */

export function MaterialCartCard({ item, onOpen, onEdit, onRemove, onQuantity, onOrder }: {
  item: CartItem; onOpen: () => void; onEdit: () => void; onRemove: () => void; onQuantity: (n: number) => void; onOrder: (blocked: boolean) => void;
}) {
  const d = item.design;
  const { getMaterial, status } = useMaterials();
  const m = getMaterial(d.materialId);
  // A catalogue Chudi added with plain "Add to cart" is material only too; its Material ID is the catalogue code (e.g. CF-MC-01).
  const catalogue = isCatalogueChudi(d);
  const materialCode = catalogue ? chudiMaterialId(d) : d.materialId ?? d.designCode ?? '—';
  let avail = { text: 'Checking availability…', color: ink(0.5) };
  let blocked = false;
  if (catalogue) avail = { text: 'Available', color: '#16845b' };
  else if (status === 'ready') {
    if (!m) { avail = { text: 'No longer available', color: '#c2414b' }; blocked = true; }
    else if (availabilityOf(m) === 'out_of_stock') { avail = { text: 'Out of stock', color: '#c2414b' }; blocked = true; }
    else if (m.quantity < item.quantity) { avail = { text: `Only ${m.quantity} left — reduce the quantity`, color: '#b7791f' }; blocked = true; }
    else if (availabilityOf(m) === 'low_stock') avail = { text: `Few left — only ${m.quantity}`, color: '#b7791f' };
    else avail = { text: 'In stock', color: '#16845b' };
  }
  return (
    <Card style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Pressable onPress={onOpen} style={{ width: 80, height: 80, borderRadius: 14, overflow: 'hidden', backgroundColor: roy(0.05) }}>
          <CatalogImage image={d.images?.full ?? ''} fit="cover" style={{ width: '100%', height: '100%' }} />
        </Pressable>
        <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
          <Chip text="MATERIAL ONLY" tone="royal" />
          <Txt numberOfLines={2} style={{ fontSize: 14, fontWeight: '600' }}>{d.name}</Txt>
          <Txt mono style={{ fontSize: 11, color: ink(0.55) }}>Material ID · {materialCode}</Txt>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: avail.color }} />
            <Txt style={{ fontSize: 11, fontWeight: '600', color: avail.color, flex: 1 }}>{avail.text}</Txt>
          </View>
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Txt style={{ fontSize: 12, color: C.goldDark, fontWeight: '700' }}>{rupee(d.price)} <Txt style={{ fontSize: 11, color: ink(0.5), fontWeight: '400' }}>× {item.quantity} = {rupee(d.price * item.quantity)}</Txt></Txt>
        <QuantityStepper value={item.quantity} onChange={onQuantity} />
      </View>
      <Txt style={{ fontSize: 10.5, color: ink(0.5) }}>Unstitched fabric only — no measurements or tailoring for this item.</Txt>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <Pressable onPress={onEdit} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Pencil size={13} color={C.royal} /><Txt style={{ fontSize: 12, fontWeight: '600', color: C.royal }}>Edit</Txt></Pressable>
        <Pressable onPress={onRemove} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Trash2 size={13} color={ink(0.5)} /><Txt style={{ fontSize: 12, fontWeight: '600', color: ink(0.55) }}>Remove</Txt></Pressable>
        <View style={{ flex: 1 }} />
        <Pressable onPress={() => onOrder(blocked)} style={{ opacity: blocked ? 0.45 : 1 }}><Txt style={{ fontSize: 12, fontWeight: '700', color: C.royal }}>Order this</Txt></Pressable>
      </View>
    </Card>
  );
}

/* ---------------- 9.2  Material + Stitching ---------------- */

export function StitchCartCard({ item, onOpen, onEdit, onRemove, onOrder }: {
  item: CartItem; onOpen: () => void; onEdit: () => void; onRemove: () => void; onOrder: () => void;
}) {
  const d = item.design;
  const sel = d.customSelection;
  const { selectedDesign } = useCart();
  const { confirmedMeasurements, savedMeasurements } = useMeasurement();
  const { getMaterial } = useMaterials();
  // Parts: from the saved customisation; older custom items fall back to their saved label / value list.
  const parts = sel?.parts ?? (d.customDetails ?? []).map((x, i) => ({ key: `d${i}`, label: x.label, value: x.value, image: x.image, materialId: x.materialId }));
  const material = parts.find((p) => p.key === 'material');
  const materialId = d.materialId ?? sel?.baseDesign?.designCode ?? material?.materialId;
  const materialLive = getMaterial(d.materialId);
  const materialImage = material?.image ?? sel?.baseDesign?.images?.full ?? d.images?.full;
  const componentParts = parts.filter((p) => ['neck', 'back', 'sleeve', 'top', 'bottom'].includes(p.key));
  const detailParts = componentParts.length ? componentParts : parts.filter((p) => p.key !== 'material' && p.label !== 'Material');
  // Measurement: the method picked while customising + whether a profile has been confirmed for the order being placed right now.
  const methodTitle = sel?.measurementTitle ?? d.customDetails?.find((x) => /measure/i.test(x.label))?.value ?? 'Not chosen yet';
  // criterion 16: each cart item shows ITS OWN confirmed profile (Design.measurementRef), not the shared list
  const ref = d.measurementRef;
  const liveProfile = ref ? savedMeasurements.find((m) => m.id === ref.profileId) : undefined;
  const refStale = !!ref && (!liveProfile || (liveProfile.version ?? 1) !== ref.version);
  const confirmedNow = ref ? !refStale : selectedDesign?.id === d.id && confirmedMeasurements.length > 0;
  const refs = (d.designStudio?.selections ?? []).filter((s) => s.references?.length);
  const extra = additionalCharge(d);
  const tailoring = tailoringCharge(item);
  const price = d.price * item.quantity;
  const garment = d.suitableGarment ?? d.category;

  return (
    <Card style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Pressable onPress={onOpen} style={{ width: 80, height: 80, borderRadius: 14, overflow: 'hidden', backgroundColor: roy(0.05) }}>
          {d.customImageUri ? <Image source={{ uri: d.customImageUri }} resizeMode="cover" style={{ width: '100%', height: '100%' }} /> : <CatalogImage image={materialImage ?? ''} fit="cover" style={{ width: '100%', height: '100%' }} />}
        </Pressable>
        <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
          <Chip text="MATERIAL + STITCHING" tone="gold" />
          <Txt numberOfLines={2} style={{ fontSize: 14, fontWeight: '600' }}>{d.name}</Txt>
          <Txt style={{ fontSize: 11, color: ink(0.55) }}>{garment}</Txt>
          <Txt style={{ fontSize: 10.5, color: C.royal, fontWeight: '600' }}>Tap to view preview &amp; details</Txt>
        </View>
      </View>

      <View style={{ borderTopWidth: 1, borderTopColor: roy(0.07), paddingTop: 6 }}>
        <Row label="Material">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Thumb image={materialImage} />
            <View style={{ flex: 1 }}>
              <Txt mono numberOfLines={1} style={{ fontSize: 12, fontWeight: '700' }}>{materialId ?? material?.value ?? '—'}</Txt>
              {material?.value && material.value !== materialId ? <Txt numberOfLines={1} style={{ fontSize: 10.5, color: ink(0.5) }}>{material.value}</Txt> : null}
              {d.materialId && materialLive && availabilityOf(materialLive) === 'out_of_stock' ? <Txt style={{ fontSize: 10.5, color: '#c2414b', fontWeight: '600' }}>Out of stock — edit to choose another</Txt> : null}
            </View>
          </View>
        </Row>
        <Row label="Garment category"><Txt style={{ fontSize: 12.5, fontWeight: '600' }}>{d.category}</Txt></Row>
        <Row label="Measurement">
          <Txt style={{ fontSize: 12.5, fontWeight: '600' }}>{methodTitle}</Txt>
          <Txt style={{ fontSize: 10.5, fontWeight: '600', marginTop: 1, color: confirmedNow ? '#16845b' : '#b7791f' }}>
            {ref
              ? refStale
                ? `${ref.name} changed since you confirmed it — you confirm it again before paying`
                : `Confirmed · ${ref.name} · v${ref.version}`
              : confirmedNow
                ? `Confirmed · ${confirmedMeasurements.map((m) => m.name).join(', ')}`
                : 'Not confirmed yet — you confirm the profile before paying'}
          </Txt>
        </Row>
        {detailParts.map((p) => (
          <Row key={p.key} label={p.label.replace(/^Choose Your /i, '')}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              {p.image ? <Thumb image={p.image} size={26} /> : null}
              <Txt numberOfLines={2} style={{ flex: 1, fontSize: 12.5, fontWeight: '600' }}>{p.value}</Txt>
            </View>
          </Row>
        ))}
        {refs.length > 0 && (
          <Row label="Uploaded references">
            {refs.map((s) => {
              const cat = STUDIO_CATEGORIES.find((c) => c.key === s.category);
              return (
                <View key={s.category} style={{ marginBottom: 6 }}>
                  <Txt style={{ fontSize: 10.5, color: ink(0.55), marginBottom: 3 }}>{cat?.short ?? s.categoryTitle} · {s.references!.length} image{s.references!.length > 1 ? 's' : ''}</Txt>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    {s.references!.map((r) => <Image key={r.id} source={{ uri: r.uri }} resizeMode="cover" style={{ width: 40, height: 40, borderRadius: 8, backgroundColor: roy(0.06) }} />)}
                  </View>
                </View>
              );
            })}
            <Txt style={{ fontSize: 10, color: C.goldDark }}>Reference only · CATTERFLY reviews before confirmation</Txt>
          </Row>
        )}
      </View>

      <View style={{ borderTopWidth: 1, borderTopColor: roy(0.07), paddingTop: 8, gap: 3 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Txt style={{ fontSize: 12, color: ink(0.6) }}>Material &amp; design</Txt><Txt style={{ fontSize: 12, fontWeight: '600' }}>{rupee(price)}</Txt></View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Txt style={{ fontSize: 12, color: ink(0.6) }}>Tailoring charges</Txt><Txt style={{ fontSize: 12, fontWeight: '600', color: tailoring > 0 ? undefined : ink(0.5) }}>{tailoring > 0 ? rupee(tailoring) : PRICING.stitching === 0 ? 'Included' : '—'}</Txt></View>
        {(extra > 0 || refs.length > 0) && (
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Txt style={{ fontSize: 12, color: ink(0.6) }}>Additional charges</Txt>
            <Txt style={{ fontSize: 12, fontWeight: '600', color: extra > 0 ? undefined : '#b7791f' }}>{extra > 0 ? rupee(extra) : 'If any — after design review'}</Txt>
          </View>
        )}
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <Pressable onPress={onEdit} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Scissors size={13} color={C.royal} /><Txt style={{ fontSize: 12, fontWeight: '600', color: C.royal }}>Edit customisation</Txt></Pressable>
        <Pressable onPress={onRemove} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Trash2 size={13} color={ink(0.5)} /><Txt style={{ fontSize: 12, fontWeight: '600', color: ink(0.55) }}>Remove</Txt></Pressable>
        <View style={{ flex: 1 }} />
        <Pressable onPress={onOrder}><Txt style={{ fontSize: 12, fontWeight: '700', color: C.royal }}>Order this</Txt></Pressable>
      </View>
    </Card>
  );
}