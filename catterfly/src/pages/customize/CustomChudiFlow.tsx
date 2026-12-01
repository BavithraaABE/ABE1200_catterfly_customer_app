// LOCATION: src/pages/customize/CustomChudiFlow.tsx   (REPLACE the existing file)
// CHANGE (15.1 Save & Resume): every choice (material, design steps, uploaded references, measurement method, current step, preview-allowance key) is
//   autosaved as a draft (lib/shopStitchDraft.ts). If the customer leaves midway, the tailoring gate offers "Resume" and this flow re-opens exactly where they
//   stopped. The draft is removed when the garment goes to the cart / the order starts. Editing a cart line is NOT a draft (it already lives in the cart).
// EARLIER CHANGE (final customisation review): "Add to Cart" (and confirming an edit of a cart line) now opens the Final Customisation Review
//   (components/FinalCustomisationReview.tsx — material, measurement, design, tailoring) and the garment is only put in the cart after the customer confirms it there.
// EARLIER (unified cart): each customised garment saves its own choices on the cart item (Design.customSelection) + its uploaded references
//   (Design.designStudio). "Edit customisation" in the cart opens this flow as /customize/chudi?edit=<cart item id> with everything pre-filled; confirming
//   replaces that cart line (same position) — it never touches other cart lines. Editing reuses the item's preview-allowance key.
// CHANGE (combined garment preview): after all components are picked, the preview screen now shows the combined design
//   (Material · Neck · Sleeve · Top/Kurti · Bottom), lets the customer CHANGE any selection from it, shows the design-preview allowance left
//   (membership plan + Admin limits), SAVES the combination, CONFIRMS the final design (Order / Add to Cart unlock after that) and states
//   that the preview is a visual reference, not a guarantee of the finished garment. Generation / allowance gating itself is unchanged.
// EARLIER (design customisation): the Pattern / Neckline / Sleeve / Pant steps now give TWO ways to choose:
//   OPTION 1 — "Pick a design": CATTERFLY catalogue (recommended for the customer's BODY SHAPE first, then all designs) — unchanged cards, Design IDs.
//   OPTION 2 — "Upload your own": reference images from the phone gallery + optional instructions, saved against the order and reviewed by CATTERFLY.
//   Uploaded designs are references only (clearly stated) and are not drawn by the AI preview. No separate Design Studio screen any more.
// LOCATION: src/pages/customize/CustomChudiFlow.tsx   (REPLACE the existing file)
// CHANGE: opened from a Material Details page ("CUSTOMISE & STITCH" -> /customize/chudi?material=ID) the chosen material is pre-selected
//         in the fabric step and the flow starts at the pattern step. The fabric stays editable from the review screen.
// CHANGE: "Generate preview" now checks the customer's design-preview allowance (Essentials / Signature, per order) before it runs and records each use.
// Chudi "Made-to-Measure Atelier" flow, built the same way as the Custom Kurti flow:
//   fabric -> pattern -> neckline -> back neck -> sleeve -> pant -> measurement -> review -> AI preview -> order.
//   The "Choose Your Fabric" step is only for the banner flow. When the customer starts from a catalogue chudi
//   (Start Customization -> Made-to-Measure Atelier) that chudi already IS the material, so the fabric step is skipped.
// Opened from the Chudi banner on the Designs page (/customize/chudi) or from Serviceability -> "Made-to-Measure Atelier".
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, Info, Sparkles, SlidersHorizontal, Wand2 } from 'lucide-react-native';
import { Alert, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import {
  chudiSteps,
  type ChudiBaseMaterial,
  type KurtiStep,
  measurementOptions,
  measurementOptionFor,
  generateChudiPreview,
  displayLabel,
  buildCustomDesign,
  type CustomOption,
  type MeasurementMethod,
  type AngleResult,
} from '../../data/customize';
import { CatalogImage, ColorFilterSheet, DesignThumb } from '../../components/catalog';
import { OptionCard, MeasurementMethodTile, SelectionSummaryRow, GeneratedLookGallery, StepProgress } from '../../components/customize';
import { useCart } from '../../contexts/CartContext';
import { useDesignStudio } from '../../contexts/DesignStudioContext';
import { DesignReferenceUpload } from '../../components/DesignReferenceUpload';
import { REFERENCE_DISCLAIMER, REVIEW_NOTICE, STEP_TO_STUDIO, UPLOAD_OPTION_PREFIX } from '../../data/designStudio';
import { usePlanMembership } from '../../contexts/MembershipPlanContext'; // NEW: design-preview limit
import { chudiMaterialId } from '../../lib/designLabel';
import { PreviewActions, PreviewAllowance, PreviewComposition, PreviewDisclaimer, SavedCombinationsList, buildComposition } from '../../components/CombinedPreview'; // NEW
import { useSavedCombinations, type SavedCombination } from '../../lib/savedCombinations'; // NEW
import { getResumeDraft, useShopStitchDraft } from '../../lib/shopStitchDraft'; // NEW: save & resume (15.1)
import { useServiceability } from '../../contexts/ServiceabilityContext';
import { FinalCustomisationReview } from '../../components/FinalCustomisationReview'; // NEW
import { useMaterials } from '../../contexts/MaterialContext';
import { useUser } from '../../contexts/UserContext';
import { useCatalogue } from '../../contexts/CatalogueContext';
import { materialToOption } from '../../lib/materialCatalogue';
import type { Design, CustomSelection } from '../../types';
import { useLanguage } from '../../contexts/LanguageContext';
import { useNavigate, useSearchParams } from '../../nav/router';
import { C, gld, ink, roy, shadow } from '../../theme';
import { Badge, Button, Card, GoldText, Grid, Txt } from '../../ui';

/** Customer-facing material ID of a catalogue chudi (e.g. "CF-MC-01") — shown instead of the descriptive name. */
const materialCode = (d: Design) => chudiMaterialId(d);

export default function CustomChudiFlow() {
  const navigate = useNavigate();
  const insets = useSafeAreaInsets();
  const { t, language } = useLanguage();
  const [params] = useSearchParams();
  const presetMaterialId = params.get('material');
  const editParam = params.get('edit');
  const presetApplied = useRef(!!(!editParam && getResumeDraft('chudi'))); // a resumed draft keeps ITS material, not the ?material preset
  const studio = useDesignStudio();
  // a new customisation starts with no uploaded references from an earlier, abandoned one
  const { items: cartItems } = useCart();
  // Edit mode: the cart line being edited (its choices fill the steps and the flow opens on the review screen).
  const [editingId, setEditingId] = useState<string | null>(editParam);
  const editItem = useMemo(() => (editParam ? cartItems.find((i) => i.design.id === editParam)?.design ?? null : null), []); // eslint-disable-line react-hooks/exhaustive-deps
  const editSel: CustomSelection | undefined = editItem?.customSelection;
  // NEW (15.1): a saved draft handed over by the tailoring gate ("Resume where I left off"). Never combined with editing a cart line.
  const resumeDraft = useRef(editParam ? null : getResumeDraft('chudi')).current;
  const draftStore = useShopStitchDraft('chudi');
  // what the steps are restored from: the cart line being edited, else the saved draft
  const seed = editSel ?? (resumeDraft ? { selectionIds: resumeDraft.selectionIds, uploadKeys: resumeDraft.uploadKeys, baseDesign: resumeDraft.baseDesign } : undefined);
  useEffect(() => { studio.reset(); const snap = editItem?.designStudio ?? resumeDraft?.studio; if (snap) studio.restore(snap); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [stepIndex, setStepIndex] = useState(() => {
    if (editSel) return chudiSteps.filter((s) => !editSel.baseDesign || s.key !== 'fabric').length + 1;
    if (resumeDraft) {
      const list = chudiSteps.filter((s) => !resumeDraft.baseDesign || s.key !== 'fabric');
      if (resumeDraft.stepKey === 'review') return list.length + 1;
      if (resumeDraft.stepKey === 'measurement') return list.length;
      return Math.max(0, list.findIndex((s) => s.key === resumeDraft.stepKey));
    }
    return 0;
  });
  const [selections, setSelections] = useState<Record<string, CustomOption>>(() => {
    if (!seed) return {};
    const init: Record<string, CustomOption> = {};
    chudiSteps.forEach((s) => {
      if (s.key === 'fabric') return; // restored below, once the live material list has loaded
      const id = seed.selectionIds[s.key];
      const opt = id ? s.options.find((o) => o.id === id) : undefined;
      if (opt) init[s.key] = opt;
      else if (seed.uploadKeys.includes(s.key)) init[s.key] = { id: `${UPLOAD_OPTION_PREFIX}${STEP_TO_STUDIO[s.key]}`, name: 'Own design (uploaded reference — CATTERFLY will review)', image: '' };
    });
    return init;
  });
  const [pendingOptionId, setPendingOptionId] = useState<string | null>(null);
  const [measurement, setMeasurement] = useState<MeasurementMethod | null>(((editSel?.measurement ?? resumeDraft?.measurement) as MeasurementMethod | null) ?? null);
  const [pendingMeasurement, setPendingMeasurement] = useState<MeasurementMethod | null>(null);
  const [editTarget, setEditTarget] = useState<number | null>(null);
  const [generating, setGenerating] = useState(false);
  const [views, setViews] = useState<AngleResult[]>([]);
  const [selectedColorIds, setSelectedColorIds] = useState<string[]>([]);
  const [selectedFabricNames, setSelectedFabricNames] = useState<string[]>([]);
  const [colorSheetOpen, setColorSheetOpen] = useState(false);
  const { selectedDesign, orderMode } = useCart();
  const { status: pincodeStatus } = useServiceability();
  const { user } = useUser();
  const { designs: catalogueDesigns } = useCatalogue();
  const bodyShape = user.bodyShapeProfile?.status === 'not_applicable' ? null : (user.bodyShapeProfile?.category ?? null);
  // Opened from Serviceability -> "Made-to-Measure Atelier" for a catalogue chudi: the pincode is already checked and the
  // catalogue design is the base of this order, so after the preview we go straight on to measurements.
  const [atelierBase] = useState<Design | null>(() =>
    editSel ? editSel.baseDesign ?? null :
    resumeDraft ? resumeDraft.baseDesign ?? null :
    selectedDesign && selectedDesign.category === 'Chudi' && !selectedDesign.isCustom && orderMode === 'stitch' && pincodeStatus === 'serviceable' ? selectedDesign : null,
  );
  // Steps for this order: no fabric step when a catalogue chudi (= its own material) is the base.
  const steps: KurtiStep[] = useMemo(() => (atelierBase ? chudiSteps.filter((s) => s.key !== 'fabric') : chudiSteps), [atelierBase]);
  const MEASUREMENT_INDEX = steps.length;
  const REVIEW_INDEX = steps.length + 1;
  const TOTAL_STEPS = steps.length + 1;
  const baseMaterial: ChudiBaseMaterial | null = atelierBase
    ? { name: materialCode(atelierBase), images: [atelierBase.images?.full, atelierBase.images?.closeup1].filter((x): x is string => !!x) }
    : null;
  const { materials, status: materialStatus, refresh: refreshMaterials } = useMaterials();
  // The fabric step is the live Admin Material Catalogue (name, fabric type, colour, price, availability).
  const materialOptions = useMemo(() => materials.map(materialToOption), [materials]);

  // Edit mode: put the item's material back once the live catalogue has loaded (a sold-out one is left empty so the customer picks another).
  const editFabricApplied = useRef(false);
  useEffect(() => {
    const id = seed?.selectionIds['fabric'];
    if (!id || editFabricApplied.current || materialStatus !== 'ready') return;
    editFabricApplied.current = true;
    const option = materialOptions.find((o) => o.id === id || o.materialId === id);
    if (option && !option.unavailable) setSelections((prev) => ({ ...prev, fabric: option }));
    else if (resumeDraft && !editSel) Alert.alert('Material no longer available', `${resumeDraft.materialName ?? 'The material you chose'} is sold out or has been removed. Please pick another material.`);
  }, [seed, materialStatus, materialOptions]);

  // Pre-select the material the customer came from (Material Details -> CUSTOMISE & STITCH), once the live catalogue has loaded.
  useEffect(() => {
    if (!presetMaterialId || presetApplied.current || atelierBase || materialStatus !== 'ready') return;
    presetApplied.current = true;
    const option = materialOptions.find((o) => o.materialId === presetMaterialId || o.id === presetMaterialId);
    if (!option || option.unavailable) return; // gone / out of stock: the customer simply picks a fabric as usual
    setSelections((prev) => ({ ...prev, fabric: option }));
    setStepIndex((i) => (i === 0 && steps[0]?.key === 'fabric' ? 1 : i));
  }, [presetMaterialId, atelierBase, materialStatus, materialOptions, steps]);

  const toggleColor = (id: string) => setSelectedColorIds((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));
  const toggleFabricName = (name: string) => setSelectedFabricNames((prev) => (prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]));

  const isMeasurementStep = stepIndex === MEASUREMENT_INDEX;
  const isReviewStep = stepIndex === REVIEW_INDEX;
  const currentStep = steps[stepIndex];
  // Pattern / Neckline / Sleeve / Pant can be picked from the catalogue OR uploaded by the customer
  const studioKey = currentStep ? STEP_TO_STUDIO[currentStep.key] : undefined;
  const uploadMode = !!studioKey && studio.entries[studioKey].method === 'upload';
  const uploadReady = !!studioKey && studio.hasUpload(studioKey);
  const isFabricStep = currentStep?.key === 'fabric';
  const stepOptions: CustomOption[] = currentStep ? (isFabricStep ? materialOptions : currentStep.options) : [];
  const fabricNameOptions = isFabricStep ? Array.from(new Set(stepOptions.map((o) => o.fabricType ?? o.name))).map((name) => ({ id: name, name })) : [];
  const visibleOptions = isFabricStep
    ? stepOptions.filter(
        (o) => (selectedColorIds.length === 0 || (o.colorIds ?? []).some((c) => selectedColorIds.includes(c))) && (selectedFabricNames.length === 0 || selectedFabricNames.includes(o.fabricType ?? o.name)),
      )
    : stepOptions;
  const totalFilterCount = selectedColorIds.length + selectedFabricNames.length;

  // Shape-aware suggestions are a relevance boost only. They never restrict the customer's choices.
  const shapeOptionHints: Record<string, Record<string, string[]>> = {
    'Hourglass': {
      silhouette: ['umbrella-cut', 'front-side-slit', 'both-side-tie-slit'],
      neckline: ['v-neck', 'deep-v-neck', 'square-neck'],
      back: ['back-knot-tie-up', 'back-knot-lace-up'],
      sleeve: ['petal-cuff-sleeve', 'curved-slit-sleeve'],
      bottom: ['wide-leg-culotte-pant', 'draped-dhoti-pant'],
    },
    'Pear / Triangle': {
      silhouette: ['umbrella-cut', 'both-side-tie-slit', 'front-side-slit'],
      neckline: ['boat-neck-wide', 'square-neck', 'floral-collar-neck'],
      back: ['back-knot-tie-up'],
      sleeve: ['petal-cuff-sleeve', 'lace-button-sleeve'],
      bottom: ['wide-leg-culotte-pant'],
    },
    'Apple / Round': {
      silhouette: ['front-slit', 'straight-cut', 'umbrella-cut'],
      neckline: ['v-neck', 'deep-v-neck', 'deep-u-neck'],
      back: ['back-knot-tie-up'],
      sleeve: ['lace-button-sleeve', 'curved-slit-sleeve'],
      bottom: ['cropped-tapered-pant', 'wide-leg-culotte-pant'],
    },
    'Rectangle': {
      silhouette: ['umbrella-cut', 'both-side-tie-slit', 'side-tie-slit'],
      neckline: ['square-neck', 'boat-neck-wide', 'flower-cutout-neck'],
      back: ['back-knot-lace-up', 'back-knot-tie-up'],
      sleeve: ['petal-cuff-sleeve'],
      bottom: ['wide-leg-culotte-pant', 'draped-dhoti-pant'],
    },
    'Inverted Triangle': {
      silhouette: ['straight-cut', 'front-side-slit', 'umbrella-cut'],
      neckline: ['v-neck', 'deep-v-neck', 'deep-u-neck'],
      back: ['back-knot-tie-up'],
      sleeve: ['curved-slit-sleeve'],
      bottom: ['wide-leg-culotte-pant', 'draped-dhoti-pant'],
    },
  };
  const popularOptionHints: Record<string, string[]> = { silhouette: ['umbrella-cut', 'straight-cut'], neckline: ['v-neck', 'round-neck'], back: ['back-knot-tie-up'], sleeve: ['petal-cuff-sleeve', 'curved-slit-sleeve'], bottom: ['wide-leg-culotte-pant', 'cropped-tapered-pant'] };
  const currentHints = currentStep ? (bodyShape ? (shapeOptionHints[bodyShape]?.[currentStep.key] ?? popularOptionHints[currentStep.key] ?? []) : (popularOptionHints[currentStep.key] ?? [])) : [];
  const recommendedOptions = currentHints.length
    ? [...visibleOptions].filter((o) => currentHints.includes(o.id)).sort((a, b) => currentHints.indexOf(a.id) - currentHints.indexOf(b.id)).slice(0, 2)
    : [];
  const chudiInspiration = currentStep?.key === 'silhouette'
    ? catalogueDesigns.filter((d) => d.category === 'Chudi' && !d.isCustom).slice(0, 3)
    : [];

  const confirmStep = () => {
    if (!pendingOptionId) return;
    const option = stepOptions.find((o) => o.id === pendingOptionId);
    if (!option || option.unavailable) return;
    setSelections((prev) => ({ ...prev, [currentStep.key]: option }));
    setPendingOptionId(null);
    if (editTarget !== null) {
      setEditTarget(null);
      setStepIndex(REVIEW_INDEX);
    } else {
      setStepIndex((i) => i + 1);
    }
  };
  // "Upload your own": the step stores a placeholder choice (the images themselves live in the Design Studio context and go to CATTERFLY for review)
  const confirmUpload = () => {
    if (!studioKey || !uploadReady) return;
    const placeholder: CustomOption = { id: `${UPLOAD_OPTION_PREFIX}${studioKey}`, name: 'Own design (uploaded reference — CATTERFLY will review)', image: '' };
    setSelections((prev) => ({ ...prev, [currentStep.key]: placeholder }));
    setPendingOptionId(null);
    if (editTarget !== null) {
      setEditTarget(null);
      setStepIndex(REVIEW_INDEX);
    } else {
      setStepIndex((i) => i + 1);
    }
  };
  const confirmMeasurement = () => {
    if (!pendingMeasurement) return;
    setMeasurement(pendingMeasurement);
    setPendingMeasurement(null);
    if (editTarget !== null) {
      setEditTarget(null);
      setStepIndex(REVIEW_INDEX);
    } else {
      setStepIndex((i) => i + 1);
    }
  };
  const goBack = () => {
    if (editTarget !== null) {
      setEditTarget(null);
      setPendingOptionId(null);
      setPendingMeasurement(null);
      setStepIndex(REVIEW_INDEX);
      return;
    }
    if (stepIndex === 0) {
      navigate(-1);
      return;
    }
    setPendingOptionId(null);
    setPendingMeasurement(null);
    setStepIndex((i) => i - 1);
  };
  const editStep = (index: number) => {
    setEditTarget(index);
    setPendingOptionId(null);
    setPendingMeasurement(null);
    setStepIndex(index);
  };
  // NEW: design-preview allowance (Essentials 3 / Signature 5 per order — Admin-configurable). The key stands in for the order until it is placed.
  const plan = usePlanMembership();
  const draftKey = useRef(editSel?.draftKey ?? resumeDraft?.draftKey ?? `DRAFT-${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`);
  // NEW: re-apply a saved combination (uploaded-own designs are not part of saved combinations; sold-out materials are skipped)
  const applySaved = (c: SavedCombination) => {
    const next: Record<string, CustomOption> = {};
    steps.forEach((s) => {
      const id = c.selectionIds[s.key];
      if (!id) return;
      const pool = s.key === 'fabric' ? materialOptions : s.options;
      const o = pool.find((x) => x.id === id);
      if (o && !o.unavailable) next[s.key] = o;
    });
    setSelections((prev) => ({ ...prev, ...next }));
    const missing = steps.filter((s) => c.selectionIds[s.key] && !next[s.key]).map((s) => s.title.replace(/^Choose Your /i, ''));
    if (missing.length) Alert.alert('Some choices are no longer available', `Please pick again: ${missing.join(', ')}.`);
  };
  const generate = async () => {
    const gate = plan.tryUse('preview', draftKey.current); // NEW: checks the limit and records this preview
    if (!gate.ok) {
      Alert.alert('Design preview limit reached', gate.message);
      return;
    }
    setGenerating(true);
    setViews([]);
    // uploaded designs are references for CATTERFLY, not catalogue images, so the AI preview is built from the catalogue picks only
    const catalogueSelections: Record<string, CustomOption> = {};
    Object.keys(selections).forEach((k) => { if (!selections[k].id.startsWith(UPLOAD_OPTION_PREFIX)) catalogueSelections[k] = selections[k]; });
    await generateChudiPreview(catalogueSelections, measurement, (result) => {
      setViews((prev) => [...prev, result]);
    }, baseMaterial);
    setGenerating(false);
  };

  // NEW (15.1): autosave the draft whenever the customer changes something (debounced), and once more when they leave the screen.
  // Not used while editing a cart line, and stopped for good once the garment has gone to the cart / the order has started.
  const draftDone = useRef(false);
  const latestDraft = useRef<Parameters<typeof draftStore.save>[0] | null>(null);
  useEffect(() => {
    if (editingId || draftDone.current) { latestDraft.current = null; return; }
    const selectionIds: Record<string, string> = {};
    const uploadKeys: string[] = [];
    steps.forEach((s) => {
      const o = selections[s.key];
      if (!o) return;
      if (o.id.startsWith(UPLOAD_OPTION_PREFIX)) uploadKeys.push(s.key);
      else selectionIds[s.key] = o.id;
    });
    const stepKey = stepIndex >= REVIEW_INDEX ? 'review' : stepIndex === MEASUREMENT_INDEX ? 'measurement' : steps[stepIndex]?.key ?? 'review';
    const fabric = selections['fabric'];
    latestDraft.current = { materialId: fabric?.materialId, materialName: fabric?.name ?? (atelierBase ? materialCode(atelierBase) : undefined), selectionIds, uploadKeys, studio: studio.snapshot(), measurement, stepKey, baseDesign: atelierBase ?? undefined, draftKey: draftKey.current };
    const timer = setTimeout(() => { if (latestDraft.current && !draftDone.current) draftStore.save(latestDraft.current); }, 500);
    return () => clearTimeout(timer);
  }, [selections, measurement, stepIndex, studio.entries, editingId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { if (latestDraft.current && !draftDone.current) draftStore.save(latestDraft.current); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const finishDraft = () => { draftDone.current = true; latestDraft.current = null; draftStore.clear(); };

  let title = t('kurtiReviewTitle');
  if (isMeasurementStep) title = t('kurtiMeasurementsTitle');
  else if (!isReviewStep) title = editTarget !== null ? `${t('kurtiEditPrefix')} ${currentStep.title}` : currentStep.title;

  return (
    <View style={{ flex: 1, backgroundColor: C.ivory, paddingTop: insets.top }}>
      <StatusBar style="dark" />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 8, paddingVertical: 12, backgroundColor: 'rgba(253,246,236,0.95)', borderBottomWidth: 1, borderBottomColor: gld(0.15) }}>
        <Pressable onPress={goBack} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#fff', borderWidth: 1, borderColor: gld(0.3), alignItems: 'center', justifyContent: 'center' }}>
          <ChevronLeft size={18} color={C.royal} />
        </Pressable>
        <GoldText display numberOfLines={1} style={{ fontSize: 17, fontWeight: '700' }}>{title}</GoldText>
      </View>
      <StepProgress total={TOTAL_STEPS} activeCount={isReviewStep ? TOTAL_STEPS : stepIndex + 1} />

      {isReviewStep ? (
        <ReviewStep onDraftDone={finishDraft} editingId={editingId} onEditingIdChange={setEditingId} draftKeyValue={draftKey.current} selections={selections} measurement={measurement} onEditStep={editStep} onBack={() => navigate(-1)} generating={generating} views={views} onGenerate={generate} atelierBase={atelierBase} steps={steps} measurementIndex={MEASUREMENT_INDEX}
          previewsLeft={plan.previewsLeft(draftKey.current)} previewLimit={plan.previewLimit} planName={plan.isSignature ? 'Signature' : 'Essentials'}
          onChangeSelection={(i) => { setViews([]); editStep(i); }} onApplySaved={applySaved} />
      ) : isMeasurementStep ? (
        <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 20 }}>
          <Txt style={{ fontSize: 13, color: ink(0.6), marginBottom: 16 }}>{language === 'ta' ? 'உங்கள் அளவுகளை எப்படி பகிர விரும்புகிறீர்கள் என்று சொல்லுங்கள்.' : "Chudi sets are made to fit — tell us how you'd like to share your measurements."}</Txt>
          <ScrollView contentContainerStyle={{ gap: 12 }}>
            {measurementOptions.map((opt) => (
              <MeasurementMethodTile key={opt.method} option={opt} selected={pendingMeasurement === opt.method} onSelect={() => setPendingMeasurement(opt.method)} />
            ))}
          </ScrollView>
          <Button fullWidth disabled={!pendingMeasurement} onPress={confirmMeasurement} style={{ marginTop: 20 }}>
            {pendingMeasurement ? t('kurtiConfirmContinue') : t('kurtiSelectHowMeasure')}
          </Button>
        </View>
      ) : (
        <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 20 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <Txt style={{ fontSize: 13, color: ink(0.6), flex: 1 }}>{currentStep.subtitle}</Txt>
            {isFabricStep && (
              <Pressable onPress={() => setColorSheetOpen(true)} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: C.royal, alignItems: 'center', justifyContent: 'center' }}>
                <SlidersHorizontal size={14} color={C.goldLight} />
                {totalFilterCount > 0 && (
                  <View style={{ position: 'absolute', top: -4, right: -4, minWidth: 16, height: 16, borderRadius: 8, paddingHorizontal: 3, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center' }}>
                    <Txt style={{ fontSize: 9, fontWeight: '700', color: C.royalDark }}>{totalFilterCount}</Txt>
                  </View>
                )}
              </Pressable>
            )}
          </View>
          {studioKey && (
            <View style={{ flexDirection: 'row', marginBottom: 12, padding: 4, borderRadius: 14, backgroundColor: roy(0.07), gap: 4 }}>
              {([['pick', 'Pick a design'], ['upload', 'Upload your own']] as const).map(([mode, label]) => {
                const on = (mode === 'upload') === uploadMode;
                return (
                  <Pressable key={mode} onPress={() => studio.setMethod(studioKey, mode)} style={[{ flex: 1, paddingVertical: 10, borderRadius: 11, alignItems: 'center', backgroundColor: on ? '#fff' : 'transparent' }, on && shadow(3, C.royal, 0.12)]}>
                    <Txt style={{ fontSize: 12.5, fontWeight: on ? '700' : '500', color: on ? C.royal : ink(0.5) }}>{label}</Txt>
                  </Pressable>
                );
              })}
            </View>
          )}
          <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
            {uploadMode && studioKey ? (
              <DesignReferenceUpload catKey={studioKey} />
            ) : isFabricStep && materialStatus !== 'ready' ? (
              <View style={{ alignItems: 'center', paddingVertical: 48, gap: 12 }}>
                <Txt style={{ textAlign: 'center', color: ink(0.55), fontSize: 14 }}>
                  {materialStatus === 'loading' ? 'Loading the latest materials…' : 'We couldn’t load the latest materials. Please check your connection.'}
                </Txt>
                {materialStatus === 'unavailable' && <Button onPress={() => void refreshMaterials()}>Try again</Button>}
              </View>
            ) : (
            <>
            {studioKey && !user.bodyShapeProfile && (
              <Pressable onPress={() => navigate('/body-shape-suggestion')} style={{ marginBottom: 14, borderRadius: 14, borderWidth: 1, borderColor: gld(0.5), backgroundColor: gld(0.08), padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Sparkles size={16} color={C.goldDark} />
                <View style={{ flex: 1 }}>
                  <Txt style={{ fontSize: 12.5, fontWeight: '700', color: C.royalDark }}>Get picks for your body shape</Txt>
                  <Txt style={{ fontSize: 11, color: ink(0.55), marginTop: 2 }}>Tell us your body shape and we will recommend the {currentStep.title.replace(/^Choose Your /i, '').toLowerCase()} designs that suit you best.</Txt>
                </View>
                <Txt style={{ fontSize: 12, fontWeight: '700', color: C.goldDark }}>Add</Txt>
              </Pressable>
            )}
            {recommendedOptions.length > 0 && (
              <View style={{ marginBottom: 18 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 5 }}>
                  <Sparkles size={15} color={C.goldDark} />
                  <Txt style={{ fontSize: 15, fontWeight: '700', color: C.royal }}>{bodyShape ? 'Recommended for your body shape' : 'Popular Chudi picks'}</Txt>
                  <Badge tone="gold">For you</Badge>
                </View>
                <Txt style={{ fontSize: 11, color: ink(0.55), marginBottom: 10 }}>
                  {bodyShape ? `Suggestions based on your ${bodyShape} body-shape profile. You can still choose any design below.` : 'Popular options from the Chudi customization catalogue. You can choose any design below.'}
                </Txt>
                <Grid cols={2} gap={12}>
                  {recommendedOptions.map((option) => (
                    <View key={`recommended-${option.id}`}>
                      <OptionCard option={option} selected={pendingOptionId === option.id} onSelect={() => setPendingOptionId(option.id)} accent={C.gold} />
                      <Txt style={{ fontSize: 10, color: C.goldDark, fontWeight: '700', marginTop: 4 }}>Recommended</Txt>
                    </View>
                  ))}
                </Grid>
              </View>
            )}
            {chudiInspiration.length > 0 && (
              <View style={{ marginBottom: 18 }}>
                <Txt style={{ fontSize: 14, fontWeight: '700', color: C.royal, marginBottom: 8 }}>Chudi catalogue inspiration</Txt>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
                  {chudiInspiration.map((design) => (
                    <Pressable key={design.id} onPress={() => navigate(`/designs/${design.id}`)} style={{ width: 112 }}>
                      <DesignThumb design={design} style={{ width: 112, height: 128 }} />
                      <Txt numberOfLines={2} style={{ fontSize: 11, fontWeight: '600', marginTop: 5 }}>{design.name}</Txt>
                      <Txt style={{ fontSize: 10, color: ink(0.5) }}>View design</Txt>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            )}
            <Txt style={{ fontSize: 12, fontWeight: '700', color: ink(0.65), marginBottom: 10 }}>All available options</Txt>
            <Grid cols={2} gap={14}>
              {visibleOptions.map((option) => (
                <OptionCard key={option.id} option={option} selected={pendingOptionId === option.id} onSelect={() => setPendingOptionId(option.id)} />
              ))}
            </Grid>
            </>
            )}
            {isFabricStep && materialStatus === 'ready' && visibleOptions.length === 0 && <Txt style={{ textAlign: 'center', color: ink(0.4), fontSize: 14, paddingVertical: 40 }}>{t('fabricNoColorMatch')}</Txt>}
          </ScrollView>
          {uploadMode ? (
            <Button fullWidth disabled={!uploadReady} onPress={confirmUpload} style={{ marginTop: 20 }}>
              {uploadReady ? 'Save my design & continue' : 'Add a reference image to continue'}
            </Button>
          ) : (
            <Button fullWidth disabled={!pendingOptionId} onPress={confirmStep} style={{ marginTop: 20 }}>
              {pendingOptionId ? (() => {
                const chosen = stepOptions.find((o) => o.id === pendingOptionId);
                return chosen ? `${t('kurtiConfirmPrefix')} ${displayLabel(chosen)}` : t('kurtiSelectOption');
              })() : t('kurtiSelectOption')}
            </Button>
          )}
        </View>
      )}

      {colorSheetOpen && (
        <ColorFilterSheet
          selectedIds={selectedColorIds}
          onToggle={toggleColor}
          onClear={() => setSelectedColorIds([])}
          onClose={() => setColorSheetOpen(false)}
          title={t('filterFabricColorTitle')}
          fabricOptions={fabricNameOptions}
          selectedFabricIds={selectedFabricNames}
          onToggleFabric={toggleFabricName}
          onClearFabric={() => setSelectedFabricNames([])}
        />
      )}
    </View>
  );
}

function ReviewStep({
  selections,
  measurement,
  onEditStep,
  onBack,
  generating,
  views,
  onGenerate,
  atelierBase,
  steps,
  measurementIndex,
  previewsLeft,
  previewLimit,
  planName,
  onChangeSelection,
  onApplySaved,
  editingId,
  onEditingIdChange,
  draftKeyValue,
  onDraftDone,
}: {
  selections: Record<string, CustomOption>;
  measurement: MeasurementMethod | null;
  onEditStep: (i: number) => void;
  onBack: () => void;
  generating: boolean;
  views: AngleResult[];
  onGenerate: () => void;
  atelierBase: Design | null;
  steps: KurtiStep[];
  measurementIndex: number;
  previewsLeft: number;
  previewLimit: number;
  planName: string;
  /** clears the current preview and opens the step so the customer can change that selection */
  onChangeSelection: (stepIndex: number) => void;
  onApplySaved: (c: SavedCombination) => void;
  /** cart line being edited (null = a new item) */
  editingId: string | null;
  onEditingIdChange: (id: string | null) => void;
  draftKeyValue: string;
  /** NEW (15.1): the garment went to the cart / the order started -> the saved draft is no longer needed */
  onDraftDone: () => void;
}) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { addToCart, selectDesign, setOrderMode, isInCart, replaceItem, items: cartLines } = useCart();
  const studio = useDesignStudio();
  const saved = useSavedCombinations(); // NEW
  const { isMaterialAvailable, ensureInStock } = useMaterials();
  // NEW: the design the customer CONFIRMED (frozen with its preview images). Order / Add to Cart only work from this.
  const [confirmedDesign, setConfirmedDesign] = useState<Design | null>(null);
  const [confirming, setConfirming] = useState(false);
  // NEW: the Final Customisation Review (opened before a garment is added to the cart / a cart line is replaced)
  const [reviewFor, setReviewFor] = useState<{ design: Design; mode: 'add' | 'replace' } | null>(null);
  const measurementOption = measurementOptionFor(measurement);
  const fabricId = selections['fabric']?.materialId;
  // The chosen material may have sold out (or been removed) since it was picked.
  const fabricGone = !!fabricId && !isMaterialAvailable(fabricId);
  const makeDesign = (): Design => ({
    ...buildCustomDesign('Chudi', `Custom ${selections['silhouette']?.name ?? 'Chudi'} Chudi`, [
      ...(atelierBase ? [{ label: 'Material', value: materialCode(atelierBase), image: atelierBase.images?.full }] : []),
      ...steps.map((step) => ({ label: step.title, value: selections[step.key] ? displayLabel(selections[step.key]) : '—', image: selections[step.key]?.image, materialId: selections[step.key]?.materialId })),
      { label: t('kurtiMeasurementsTitle'), value: measurementOption?.title ?? '—' },
    ], views),
    // unified cart: everything THIS item needs is stored on the item itself (shown + edited from the cart, frozen at order time)
    customSelection: {
      garment: 'Chudi',
      selectionIds: Object.fromEntries(steps.filter((s) => selections[s.key] && !selections[s.key].id.startsWith(UPLOAD_OPTION_PREFIX)).map((s) => [s.key, selections[s.key].id])),
      uploadKeys: steps.filter((s) => selections[s.key]?.id.startsWith(UPLOAD_OPTION_PREFIX)).map((s) => s.key),
      measurement,
      measurementTitle: measurementOption?.title,
      baseDesign: atelierBase ?? undefined,
      draftKey: draftKeyValue,
      parts: buildComposition(selections, atelierBase ? { label: materialCode(atelierBase), image: atelierBase.images?.full } : null).map((r) => ({ key: r.key, label: r.label, value: r.value, image: r.image, materialId: r.key === 'material' ? selections['fabric']?.materialId : undefined })),
    },
    designStudio: studio.snapshot(),
  });
  // Place the order: a made-to-measure chudi is always stitched (never "material only").
  // Already-serviceable atelier orders skip the pincode screen and go straight to measurements.
  const startOrder = async () => {
    if (!(await ensureInStock(fabricId))) return;
    selectDesign(confirmedDesign ?? makeDesign());
    setOrderMode('stitch');
    onDraftDone(); // NEW (15.1)
    navigate(atelierBase ? '/measurement-choice' : '/serviceability');
  };
  const rows = buildComposition(selections, atelierBase ? { label: materialCode(atelierBase), image: atelierBase.images?.full } : null);
  const selectionIds: Record<string, string> = {};
  steps.forEach((s) => { const o = selections[s.key]; if (o && !o.id.startsWith(UPLOAD_OPTION_PREFIX)) selectionIds[s.key] = o.id; });
  const isSaved = saved.isSaved('Chudi', selectionIds);
  const changeSelection = (stepKey: string) => { const i = steps.findIndex((s) => s.key === stepKey); if (i >= 0) onChangeSelection(i); };
  const saveCombination = () => {
    if (Object.keys(selectionIds).length === 0) return;
    const items = rows.map((r) => ({ label: r.label, value: r.value, image: r.image }));
    const name = `${selections['silhouette'] ? displayLabel(selections['silhouette']) : 'Custom'} Chudi`;
    const result = saved.save({ garment: 'Chudi', name, selectionIds, items });
    Alert.alert(result === 'saved' ? 'Combination saved' : 'Already saved', result === 'saved' ? 'You can reuse it any time from the review screen.' : 'This exact combination is already in your saved list.');
  };
  const confirmFinal = async () => {
    if (confirming) return;
    setConfirming(true);
    try {
      if (!(await ensureInStock(fabricId))) return;
      const d = makeDesign();
      // editing a cart line: the confirmed version replaces that line (same place in the cart) — but only after the Final Review is confirmed
      if (editingId) { setReviewFor({ design: d, mode: 'replace' }); return; }
      setConfirmedDesign(d);
      if (Object.keys(selectionIds).length > 0) saved.save({ garment: 'Chudi', name: `${selections['silhouette'] ? displayLabel(selections['silhouette']) : 'Custom'} Chudi`, selectionIds, items: rows.map((r) => ({ label: r.label, value: r.value, image: r.image })) });
    } finally {
      setConfirming(false);
    }
  };
  // NEW: customer confirmed the Final Customisation Review -> now the garment goes into the cart (or replaces the line being edited)
  const finishReview = (notes: string) => {
    if (!reviewFor) return;
    const d: Design = { ...reviewFor.design, customSelection: { ...reviewFor.design.customSelection!, customerNotes: notes || undefined, reviewConfirmedAt: new Date().toISOString() } };
    if (reviewFor.mode === 'replace' && editingId) {
      replaceItem(editingId, d);
      onEditingIdChange(d.id);
      if (Object.keys(selectionIds).length > 0) saved.save({ garment: 'Chudi', name: `${selections['silhouette'] ? displayLabel(selections['silhouette']) : 'Custom'} Chudi`, selectionIds, items: rows.map((r) => ({ label: r.label, value: r.value, image: r.image })) });
    } else {
      addToCart(d);
      onDraftDone(); // NEW (15.1): in the cart now -> no draft needed
    }
    setConfirmedDesign(d);
    setReviewFor(null);
  };
  if (reviewFor) {
    const lineQty = reviewFor.mode === 'replace' && editingId ? cartLines.find((i) => i.design.id === editingId)?.quantity ?? 1 : 1;
    return (
      <FinalCustomisationReview
        design={reviewFor.design}
        quantity={lineQty}
        confirmLabel={reviewFor.mode === 'replace' ? 'Confirm & update cart' : 'Confirm & add to cart'}
        onBack={() => setReviewFor(null)}
        onConfirm={finishReview}
      />
    );
  }
  if (views.length > 0 || generating) {
    return (
      <GeneratedLookGallery
        views={views}
        generating={generating}
        garmentName={`${selections['silhouette']?.name ?? 'Custom'} Chudi`}
        onRegenerate={() => { setConfirmedDesign(null); onGenerate(); }}
        disableRegenerate={!!confirmedDesign}
        onBack={onBack}
        backLabel="Back to Custom Chudi"
        onOrder={confirmedDesign ? startOrder : undefined}
        onAddToCart={confirmedDesign ? async () => { if (!(await ensureInStock(fabricId))) return; if (isInCart(confirmedDesign.id)) { navigate('/cart'); return; } setReviewFor({ design: confirmedDesign, mode: 'add' }); } : undefined}
        inCart={!!confirmedDesign && isInCart(confirmedDesign.id)}
        onViewCart={() => navigate('/cart')}
        extra={
          <>
            <PreviewComposition rows={rows} locked={!!confirmedDesign} onChange={changeSelection} />
            <PreviewAllowance left={previewsLeft} limit={previewLimit} planName={planName} />
            <PreviewDisclaimer />
            <PreviewActions generating={generating} saved={isSaved} confirmed={!!confirmedDesign} confirming={confirming} onSave={saveCombination} onConfirm={confirmFinal} onUnconfirm={() => setConfirmedDesign(null)} />
          </>
        }
      />
    );
  }
  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 32, gap: 12 }}>
      {atelierBase && (
        // the chudi the customer picked is the material — fixed, so no Edit button
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12, borderRadius: 16 }}>
          <View style={{ width: 48, height: 48, borderRadius: 12, overflow: 'hidden', backgroundColor: ink(0.05) }}>
            <CatalogImage image={atelierBase.images?.full ?? ''} alt={materialCode(atelierBase)} fit="cover" style={{ width: '100%', height: '100%' }} />
          </View>
          <View style={{ flex: 1 }}>
            <Txt style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.5, color: ink(0.45), fontWeight: '600' }}>Material</Txt>
            <Txt mono numberOfLines={1} style={{ fontSize: 13, fontWeight: '700', letterSpacing: 0.4 }}>{materialCode(atelierBase)}</Txt>
          </View>
        </Card>
      )}
      {Object.values(selections).some((o) => o.id.startsWith(UPLOAD_OPTION_PREFIX)) && (
        <View style={{ borderRadius: 14, backgroundColor: '#fffbeb', borderWidth: 1, borderColor: gld(0.5), padding: 13, flexDirection: 'row', gap: 8 }}>
          <Info size={15} color={C.goldDark} style={{ marginTop: 1 }} />
          <Txt style={{ flex: 1, fontSize: 11.5, color: ink(0.65), lineHeight: 17 }}>
            Designs you uploaded are references and are not drawn in the AI preview. {REFERENCE_DISCLAIMER} {REVIEW_NOTICE}
          </Txt>
        </View>
      )}
      <SavedCombinationsList list={saved.list} onApply={onApplySaved} onRemove={saved.remove} />
      {steps.map((step, i) => (
        <SelectionSummaryRow key={step.key} title={step.title} valueLabel={selections[step.key] ? displayLabel(selections[step.key]) : '—'} image={selections[step.key]?.image} onEdit={() => onEditStep(i)} />
      ))}
      <SelectionSummaryRow title={t('kurtiMeasurementsTitle')} valueLabel={measurementOption?.title ?? '—'} icon={<Sparkles size={18} color={C.royal} />} onEdit={() => onEditStep(measurementIndex)} />
      {fabricGone && (
        <View style={{ borderRadius: 14, backgroundColor: 'rgba(239,68,68,0.08)', borderWidth: 1, borderColor: 'rgba(239,68,68,0.3)', padding: 12 }}>
          <Txt style={{ fontSize: 12, color: C.red, lineHeight: 18 }}>
            {selections['fabric']?.name ?? 'The chosen material'} is no longer available. Tap “Edit” on the fabric above and pick another material.
          </Txt>
        </View>
      )}
      <PreviewAllowance left={previewsLeft} limit={previewLimit} planName={planName} />
      <Button fullWidth disabled={fabricGone || previewsLeft <= 0} style={{ marginTop: 8 }} onPress={onGenerate}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Wand2 size={16} color={C.royalDark} />
          <Txt style={{ fontSize: 15, fontWeight: '600' }}>{t('kurtiGenerateLook')}</Txt>
        </View>
      </Button>
    </ScrollView>
  );
}