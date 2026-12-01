// LOCATION: src/components/FinalCustomisationReview.tsx   (NEW file)
// FINAL CUSTOMISATION REVIEW — shown before a customised garment is added to the cart.
// Four sections (Material · Measurement · Design · Tailoring), then ONE explicit confirmation. "Add to cart" stays locked until it is ticked.
// Everything is read from what already exists (the built Design + its customSelection / designStudio, MaterialContext, MeasurementContext,
// ServiceabilityContext, CartContext, PRICING) — nothing is duplicated or re-entered. The only new input is the optional "additional instructions" box.
import React, { useState } from 'react';
import { Image, Pressable, ScrollView, TextInput, View } from 'react-native';
import { AlertTriangle, Check, ChevronLeft } from 'lucide-react-native';
import { measurementOptionFor, type MeasurementMethod } from '../data/customize';
import { useCart } from '../contexts/CartContext';
import { useMaterials } from '../contexts/MaterialContext';
import { useMeasurement } from '../contexts/MeasurementContext';
import { useServiceability } from '../contexts/ServiceabilityContext';
import { chudiMaterialId } from '../lib/designLabel';
import { colourLabel } from '../lib/materialCatalogue';
import { additionalCharge, lineTotal, tailoringCharge } from '../lib/cartItems';
import { CatalogImage } from './catalog';
import type { Design, Measurement } from '../types';
import { C, gld, ink, roy } from '../theme';
import { Button, Card, Txt } from '../ui';

const rupees = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;
const MAX_NOTES = 300;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card style={{ borderRadius: 18, paddingHorizontal: 14, paddingVertical: 12 }}>
      <Txt style={{ fontSize: 13, fontWeight: '700', color: C.royal, marginBottom: 6 }}>{title}</Txt>
      {children}
    </Card>
  );
}

function Row({ label, value, image, tone, first }: { label: string; value: string; image?: string; tone?: 'ok' | 'warn' | 'bad'; first?: boolean }) {
  const colour = tone === 'ok' ? '#15803d' : tone === 'warn' ? C.goldDark : tone === 'bad' ? C.red : undefined;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderTopWidth: first ? 0 : 1, borderTopColor: roy(0.07) }}>
      {image !== undefined && (
        <View style={{ width: 36, height: 36, borderRadius: 9, overflow: 'hidden', backgroundColor: roy(0.05) }}>
          {image ? <CatalogImage image={image} alt={value} fit="cover" style={{ width: '100%', height: '100%' }} /> : null}
        </View>
      )}
      <Txt style={{ width: 112, fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.4, color: ink(0.45), fontWeight: '600' }}>{label}</Txt>
      <Txt style={{ flex: 1, fontSize: 13, fontWeight: '700', textAlign: 'right', color: colour }}>{value}</Txt>
    </View>
  );
}

export function FinalCustomisationReview({
  design,
  quantity = 1,
  confirmLabel = 'Confirm & add to cart',
  busy,
  onBack,
  onConfirm,
}: {
  /** the customised garment, already built (customSelection + designStudio set) */
  design: Design;
  quantity?: number;
  confirmLabel?: string;
  busy?: boolean;
  onBack: () => void;
  /** called with the customer's optional instructions once they have confirmed every selection */
  onConfirm: (notes: string) => void;
}) {
  const sel = design.customSelection;
  const studio = design.designStudio;
  const { materials } = useMaterials();
  const { getMeasurementsByGarment, confirmedMeasurements } = useMeasurement();
  const { status: serviceStatus, pincode } = useServiceability();
  const { serviceOption } = useCart();
  const [notes, setNotes] = useState(sel?.customerNotes ?? '');
  const [agreed, setAgreed] = useState(false);

  if (!sel) return null;

  // ---------- Material ----------
  const part = (key: string) => sel.parts.find((p) => p.key === key);
  const base = sel.baseDesign;
  const liveMaterial = materials.find((m) => m.id === (part('material')?.materialId ?? design.materialId));
  const materialId = liveMaterial?.id ?? (base ? chudiMaterialId(base) : design.materialId ?? '—');
  const materialName = liveMaterial?.name ?? base?.name ?? part('material')?.value ?? '—';
  const fabricType = liveMaterial?.fabricType ?? base?.fabricType ?? '—';
  const colourText = liveMaterial ? `${colourLabel(liveMaterial)}${liveMaterial.printType ? ` · ${liveMaterial.printType}` : ''}` : materialName;
  const materialPrice = liveMaterial?.price ?? base?.price;
  const priceUnit = liveMaterial?.priceUnit;

  // ---------- Measurement ----------
  const method = sel.measurement as MeasurementMethod | null;
  const methodTitle = measurementOptionFor(method)?.title ?? sel.measurementTitle ?? 'Not selected';
  let profile: Measurement | undefined;
  let measurementStatus = 'Not selected yet';
  let statusTone: 'ok' | 'warn' | 'bad' = 'warn';
  if (method === 'saved') {
    const confirmed = confirmedMeasurements.find((m) => m.garment === 'chudi');
    const newest = getMeasurementsByGarment('chudi')[0];
    profile = confirmed ?? newest;
    if (confirmed) { measurementStatus = 'Confirmed for this order'; statusTone = 'ok'; }
    else if (newest) measurementStatus = 'Not confirmed yet — you will confirm it in the next step';
    else { measurementStatus = 'No saved Chudi profile yet — you can add one in the next step'; statusTone = 'bad'; }
  } else if (method) {
    measurementStatus = 'Pending — measurements are taken after you place the order';
  }
  const profileDate = profile ? (profile.measurementDate ? new Date(profile.measurementDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : profile.updatedOn) : undefined;
  const profileVersion = profile ? `v${profile.version ?? 1}${profileDate ? ` · ${profileDate}` : ''}` : '—';

  // ---------- Design ----------
  const designRows = [
    { label: 'Neck design', p: part('neck') },
    { label: 'Back neck', p: part('back') },
    { label: 'Sleeve design', p: part('sleeve') },
    { label: 'Top / Kurti design', p: part('top') },
    { label: 'Bottom design', p: part('bottom') },
  ].filter((r) => r.p);
  const uploads = studio?.selections.filter((s) => s.method === 'upload' && s.references?.length) ?? [];
  const uploadInstructions = uploads.filter((u) => u.instructions);

  // ---------- Tailoring ----------
  const item = { design, quantity };
  const stitching = tailoringCharge(item);
  const extra = additionalCharge(design);
  const awaitingReview = studio?.reviewStatus === 'pending_review' && extra === 0;
  const serviceText = serviceOption === 'doorstep' ? 'Made-to-Measure stitching · Doorstep pickup & delivery' : serviceOption === 'self-drop' ? 'Made-to-Measure stitching · Self drop-off' : 'Made-to-Measure stitching (pickup / drop-off chosen at checkout)';
  const serviceable = serviceStatus === 'serviceable' ? { text: `Serviceable${pincode ? ` · ${pincode}` : ''}`, tone: 'ok' as const }
    : serviceStatus === 'unserviceable' ? { text: `Not serviceable${pincode ? ` · ${pincode}` : ''}`, tone: 'bad' as const }
    : { text: 'Not checked yet — checked before checkout', tone: 'warn' as const };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 32, gap: 12 }} keyboardShouldPersistTaps="handled">
        <Pressable onPress={onBack} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <ChevronLeft size={16} color={C.royal} />
          <Txt style={{ fontSize: 12.5, fontWeight: '600', color: C.royal }}>Back to design</Txt>
        </Pressable>
        <Txt style={{ fontSize: 12, color: ink(0.6), lineHeight: 18 }}>Please check every detail below. Your garment is added to the cart only after you confirm.</Txt>

        <Section title="Material details">
          <Row first label="Material ID" value={materialId} image={part('material')?.image ?? base?.images?.full ?? ''} />
          <Row label="Product name" value={materialName} />
          <Row label="Fabric type" value={fabricType} />
          <Row label="Colour / design" value={colourText} />
          <Row label="Quantity" value={String(quantity)} />
          <Row label="Material price" value={materialPrice != null ? `${rupees(materialPrice)}${priceUnit ? ` ${priceUnit}` : ''}` : '—'} />
        </Section>

        <Section title="Measurement details">
          <Row first label="Method" value={methodTitle} />
          <Row label="Profile" value={profile?.name ?? '—'} />
          <Row label="Confirmation" value={measurementStatus} tone={statusTone} />
          <Row label="Version / date" value={profileVersion} />
        </Section>

        <Section title="Design details">
          {designRows.map((r, i) => (
            <Row key={r.label} first={i === 0} label={r.label} value={r.p!.value} image={r.p!.image ?? ''} />
          ))}
          {sel.uploadKeys.length > 0 && <Txt style={{ fontSize: 11, color: ink(0.55), paddingTop: 6 }}>Neck / sleeve / top / bottom marked “Own design” use your uploaded references below.</Txt>}
          <View style={{ paddingTop: 10, borderTopWidth: 1, borderTopColor: roy(0.07), marginTop: 6 }}>
            <Txt style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.4, color: ink(0.45), fontWeight: '600', marginBottom: 6 }}>Uploaded reference images</Txt>
            {uploads.length === 0 ? (
              <Txt style={{ fontSize: 12, color: ink(0.55) }}>None — all designs picked from the CATTERFLY catalogue.</Txt>
            ) : (
              uploads.map((u) => (
                <View key={u.category} style={{ marginBottom: 8 }}>
                  <Txt style={{ fontSize: 12, fontWeight: '700', marginBottom: 5 }}>{u.categoryTitle}</Txt>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                    {u.references!.map((r) => (
                      <Image key={r.id} source={{ uri: r.uri }} style={{ width: 64, height: 64, borderRadius: 10, backgroundColor: roy(0.05) }} />
                    ))}
                  </ScrollView>
                </View>
              ))
            )}
          </View>
          <View style={{ paddingTop: 10, borderTopWidth: 1, borderTopColor: roy(0.07) }}>
            <Txt style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.4, color: ink(0.45), fontWeight: '600', marginBottom: 6 }}>Additional instructions</Txt>
            {uploadInstructions.map((u) => (
              <Txt key={u.category} style={{ fontSize: 12, color: ink(0.7), marginBottom: 4 }}>
                <Txt style={{ fontSize: 12, fontWeight: '700' }}>{u.categoryTitle}: </Txt>{u.instructions}
              </Txt>
            ))}
            <TextInput
              value={notes}
              onChangeText={(v) => setNotes(v.slice(0, MAX_NOTES))}
              placeholder="Anything else our tailor should know? (optional)"
              placeholderTextColor={ink(0.35)}
              multiline
              style={{ minHeight: 70, borderRadius: 12, borderWidth: 1, borderColor: gld(0.4), backgroundColor: '#fff', padding: 10, fontSize: 13, textAlignVertical: 'top', color: C.royalDark }}
            />
            <Txt style={{ fontSize: 10.5, color: ink(0.4), textAlign: 'right', marginTop: 3 }}>{notes.length}/{MAX_NOTES}</Txt>
          </View>
        </Section>

        <Section title="Tailoring details">
          <Row first label="Service" value={serviceText} />
          <Row label="Stitching charges" value={stitching > 0 ? rupees(stitching) : 'Free'} />
          <Row label="Additional design charges" value={extra > 0 ? rupees(extra) : awaitingReview ? 'To be confirmed after CATTERFLY reviews your uploads' : 'None'} tone={awaitingReview ? 'warn' : undefined} />
          <Row label="Serviceability" value={serviceable.text} tone={serviceable.tone} />
          <Row label="Cart line total" value={rupees(lineTotal(item))} />
          {serviceStatus === 'unserviceable' && (
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 8, borderRadius: 12, backgroundColor: 'rgba(239,68,68,0.08)', borderWidth: 1, borderColor: 'rgba(239,68,68,0.3)', padding: 10 }}>
              <AlertTriangle size={14} color={C.red} style={{ marginTop: 1 }} />
              <Txt style={{ flex: 1, fontSize: 11.5, color: C.red, lineHeight: 16 }}>Stitching is not available for the PIN code you checked. You can still add this to your cart and change the delivery address at checkout.</Txt>
            </View>
          )}
        </Section>

        <Pressable onPress={() => setAgreed((a) => !a)} accessibilityRole="checkbox" accessibilityState={{ checked: agreed }} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start', borderRadius: 14, borderWidth: 1, borderColor: agreed ? C.gold : gld(0.4), backgroundColor: agreed ? gld(0.1) : '#fff', padding: 12 }}>
          <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: C.royal, backgroundColor: agreed ? C.royal : '#fff', alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
            {agreed && <Check size={14} color="#fff" />}
          </View>
          <Txt style={{ flex: 1, fontSize: 12.5, lineHeight: 18 }}>I have reviewed the material, measurement, design and tailoring details above and confirm all my selections.</Txt>
        </Pressable>

        <Button fullWidth disabled={!agreed || busy} onPress={() => onConfirm(notes.trim())}>
          {busy ? 'Please wait…' : confirmLabel}
        </Button>
      </ScrollView>
    </View>
  );
}