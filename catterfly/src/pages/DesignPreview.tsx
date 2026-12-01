// LOCATION: src/pages/DesignPreview.tsx   (NEW file)
// AI Preview step of the Made-to-Measure Chudi journey:
//   Designs -> Chudi -> product -> Start Customization -> check location -> Made-to-Measure Atelier -> Design Studio -> measurement options
//   -> AI PREVIEW (this page) -> Order Review -> Checkout.
// The preview is built from the chosen Chudi material + the catalogue designs picked in the Design Studio (neck / sleeve / top / pant).
// Designs the customer UPLOADED as references are not rendered by the AI (they are reviewed by CATTERFLY first) and are listed as such.
import React, { useMemo, useRef, useState } from 'react';
import { Info, Wand2 } from 'lucide-react-native';
import { Alert, Pressable, View } from 'react-native';
import { Page } from '../components/layout';
import { CatalogImage } from '../components/catalog';
import { GeneratedLookGallery } from '../components/customize';
import { useCart } from '../contexts/CartContext';
import { useDesignStudio } from '../contexts/DesignStudioContext';
import { usePlanMembership } from '../contexts/MembershipPlanContext';
import { useNavigate } from '../nav/router';
import { generateChudiPreview, type AngleResult, type CustomOption } from '../data/customize';
import { REFERENCE_DISCLAIMER, REVIEW_NOTICE, STUDIO_CATEGORIES, studioOptions, type StudioCategoryKey } from '../data/designStudio';
import { chudiMaterialId } from '../lib/designLabel';
import { C, gld, ink } from '../theme';
import { Button, Card, Txt } from '../ui';

// Design Studio category -> the step key generateChudiPreview() expects
const PREVIEW_KEY: Record<StudioCategoryKey, string> = { neck: 'neckline', sleeve: 'sleeve', top: 'silhouette', bottom: 'bottom' };

export default function DesignPreview() {
  const navigate = useNavigate();
  const { selectedDesign } = useCart();
  const studio = useDesignStudio();
  const plan = usePlanMembership();
  // design-preview allowance (Essentials / Signature, per order); the draft key stands in for the order until it is placed
  const draftKey = useRef(`DRAFT-${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`);
  const [views, setViews] = useState<AngleResult[]>([]);
  const [generating, setGenerating] = useState(false);

  const base = selectedDesign && selectedDesign.category === 'Chudi' && !selectedDesign.isCustom ? selectedDesign : null;

  // catalogue picks only (Option A)
  const selections = useMemo(() => {
    const out: Record<string, CustomOption> = {};
    STUDIO_CATEGORIES.forEach((c) => {
      const e = studio.entries[c.key];
      if (e.method !== 'catalogue' || !e.catalogue) return;
      const opt = studioOptions(c.key).find((o) => o.id === e.catalogue!.optionId);
      if (opt) out[PREVIEW_KEY[c.key]] = opt;
    });
    return out;
  }, [studio.entries]);
  const uploaded = STUDIO_CATEGORIES.filter((c) => studio.entries[c.key].method === 'upload' && studio.entries[c.key].references.length > 0);
  const pickedCount = Object.keys(selections).length;

  const goOn = () => navigate('/order-review');

  const generate = async () => {
    if (!base) return;
    const gate = plan.tryUse('preview', draftKey.current); // checks the limit and records this preview
    if (!gate.ok) {
      Alert.alert('Design preview limit reached', gate.message);
      return;
    }
    setGenerating(true);
    setViews([]);
    try {
      await generateChudiPreview(selections, null, (result) => setViews((prev) => [...prev, result]), {
        name: chudiMaterialId(base),
        images: [base.images?.full, base.images?.closeup1].filter((x): x is string => !!x),
      });
    } finally {
      setGenerating(false);
    }
  };

  if (!base) {
    return (
      <Page title="AI Preview" contentStyle={{ padding: 24 }}>
        <Txt style={{ color: ink(0.6), lineHeight: 21 }}>The AI preview is available for Made-to-Measure Chudi orders.</Txt>
        <Button fullWidth style={{ marginTop: 16 }} onPress={goOn}>Continue to Order Review</Button>
      </Page>
    );
  }

  if (views.length > 0 || generating) {
    return (
      <Page title="AI Preview" scroll={false}>
        <GeneratedLookGallery
          views={views}
          generating={generating}
          garmentName="Made-to-Measure Chudi"
          onRegenerate={generate}
          onBack={() => navigate('/design-studio')}
          backLabel="Edit designs"
          onOrder={goOn}
        />
      </Page>
    );
  }

  return (
    <Page title="AI Preview" contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 16 }}
      bottom={
        <View style={{ gap: 8 }}>
          <Button fullWidth onPress={generate}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Wand2 size={16} color={C.royalDark} />
              <Txt style={{ fontSize: 15, fontWeight: '600' }}>Generate AI preview</Txt>
            </View>
          </Button>
          <Button variant="outline" fullWidth onPress={goOn}>Skip preview & continue</Button>
        </View>
      }
    >
      <Txt style={{ fontSize: 10, fontWeight: '700', letterSpacing: 1.6, color: C.goldDark }}>MADE-TO-MEASURE</Txt>
      <Txt display style={{ fontSize: 20, fontWeight: '700', color: C.royal, marginTop: 4 }}>See your chudi before it is stitched</Txt>
      <Txt style={{ fontSize: 12.5, color: ink(0.55), lineHeight: 18, marginTop: 6 }}>
        Your measurements are saved. We will combine your chosen material and designs into a preview from the front, back and side.
      </Txt>

      <Card style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 52, height: 64, borderRadius: 12, overflow: 'hidden', backgroundColor: ink(0.05) }}>
          <CatalogImage image={base.images?.full ?? ''} alt={base.name} fit="cover" style={{ width: '100%', height: '100%' }} />
        </View>
        <View style={{ flex: 1 }}>
          <Txt style={{ fontSize: 10, fontWeight: '700', letterSpacing: 1.2, color: C.goldDark }}>MATERIAL</Txt>
          <Txt mono numberOfLines={1} style={{ fontSize: 13, fontWeight: '700', marginTop: 2 }}>{chudiMaterialId(base)}</Txt>
        </View>
      </Card>

      <View style={{ marginTop: 14, gap: 10 }}>
        {STUDIO_CATEGORIES.map((c) => {
          const e = studio.entries[c.key];
          const opt = selections[PREVIEW_KEY[c.key]];
          const isUpload = uploaded.some((u) => u.key === c.key);
          return (
            <Card key={c.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 44, height: 52, borderRadius: 10, overflow: 'hidden', backgroundColor: gld(0.1), alignItems: 'center', justifyContent: 'center' }}>
                {opt ? <CatalogImage image={opt.image} fit="cover" style={{ width: '100%', height: '100%' }} /> : null}
              </View>
              <View style={{ flex: 1 }}>
                <Txt style={{ fontSize: 10, fontWeight: '600', letterSpacing: 1, textTransform: 'uppercase', color: C.goldDark }}>{c.title}</Txt>
                <Txt numberOfLines={2} style={{ fontSize: 12.5, fontWeight: '600', marginTop: 2, color: opt || isUpload ? C.royalDark : ink(0.35) }}>
                  {opt ? `${opt.refId ?? opt.id} · ${opt.name}` : isUpload ? `${e.references.length} uploaded reference${e.references.length > 1 ? 's' : ''} · not in AI preview` : 'Not selected'}
                </Txt>
              </View>
            </Card>
          );
        })}
      </View>

      <EditLink onPress={() => navigate('/design-studio')} />

      {uploaded.length > 0 && (
        <View style={{ marginTop: 16, borderRadius: 14, backgroundColor: '#fffbeb', borderWidth: 1, borderColor: gld(0.5), padding: 13, flexDirection: 'row', gap: 8 }}>
          <Info size={15} color={C.goldDark} style={{ marginTop: 1 }} />
          <Txt style={{ flex: 1, fontSize: 11.5, color: ink(0.65), lineHeight: 17 }}>
            Your uploaded designs are references and are not drawn by the AI. {REFERENCE_DISCLAIMER} {REVIEW_NOTICE}
          </Txt>
        </View>
      )}
      {pickedCount === 0 && (
        <Txt style={{ fontSize: 11.5, color: ink(0.5), marginTop: 14, lineHeight: 17 }}>
          No catalogue designs are selected, so the preview will show your material only. Go back to the Design Studio to pick designs.
        </Txt>
      )}
    </Page>
  );
}

function EditLink({ onPress }: { onPress: () => void }) {
  return (
    <Pressable onPress={onPress} hitSlop={8} style={{ marginTop: 10, alignSelf: 'flex-end' }}>
      <Txt style={{ fontSize: 12, fontWeight: '700', color: C.goldDark }}>Edit designs</Txt>
    </Pressable>
  );
}