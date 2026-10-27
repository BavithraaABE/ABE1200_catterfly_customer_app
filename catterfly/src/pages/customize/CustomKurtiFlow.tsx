// LOCATION: src/pages/customize/CustomKurtiFlow.tsx   (REPLACE the existing file)
import React, { useMemo, useState } from 'react';
import { ChevronLeft, Sparkles, SlidersHorizontal, Wand2 } from 'lucide-react-native';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import {
  kurtiSteps,
  measurementOptions,
  measurementOptionFor,
  generateKurtiPreview,
  displayLabel,
  buildCustomDesign,
  type CustomOption,
  type MeasurementMethod,
  type AngleResult,
} from '../../data/customize';
import { ColorFilterSheet } from '../../components/catalog';
import { OptionCard, MeasurementMethodTile, SelectionSummaryRow, GeneratedLookGallery, StepProgress } from '../../components/customize';
import { useCart } from '../../contexts/CartContext';
import { useMaterials } from '../../contexts/MaterialContext';
import { materialToOption } from '../../lib/materialCatalogue';
import type { Design } from '../../types';
import { useLanguage } from '../../contexts/LanguageContext';
import { useNavigate } from '../../nav/router';
import { C, gld, ink } from '../../theme';
import { Button, GoldText, Grid, Txt } from '../../ui';

const MEASUREMENT_INDEX = kurtiSteps.length;
const REVIEW_INDEX = kurtiSteps.length + 1;
const TOTAL_STEPS = kurtiSteps.length + 1;

export default function CustomKurtiFlow() {
  const navigate = useNavigate();
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const [stepIndex, setStepIndex] = useState(0);
  const [selections, setSelections] = useState<Record<string, CustomOption>>({});
  const [pendingOptionId, setPendingOptionId] = useState<string | null>(null);
  const [measurement, setMeasurement] = useState<MeasurementMethod | null>(null);
  const [pendingMeasurement, setPendingMeasurement] = useState<MeasurementMethod | null>(null);
  const [editTarget, setEditTarget] = useState<number | null>(null);
  const [generating, setGenerating] = useState(false);
  const [views, setViews] = useState<AngleResult[]>([]);
  const [selectedColorIds, setSelectedColorIds] = useState<string[]>([]);
  const [selectedFabricNames, setSelectedFabricNames] = useState<string[]>([]);
  const [colorSheetOpen, setColorSheetOpen] = useState(false);
  const { materials, status: materialStatus, refresh: refreshMaterials } = useMaterials();
  // The fabric step is the live Admin Material Catalogue (name, fabric type, colour, price, availability).
  const materialOptions = useMemo(() => materials.map(materialToOption), [materials]);

  const toggleColor = (id: string) => setSelectedColorIds((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));
  const toggleFabricName = (name: string) => setSelectedFabricNames((prev) => (prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]));

  const isMeasurementStep = stepIndex === MEASUREMENT_INDEX;
  const isReviewStep = stepIndex === REVIEW_INDEX;
  const currentStep = kurtiSteps[stepIndex];
  const isFabricStep = currentStep?.key === 'fabric';
  const stepOptions: CustomOption[] = currentStep ? (isFabricStep ? materialOptions : currentStep.options) : [];
  const fabricNameOptions = isFabricStep ? Array.from(new Set(stepOptions.map((o) => o.fabricType ?? o.name))).map((name) => ({ id: name, name })) : [];
  const visibleOptions = isFabricStep
    ? stepOptions.filter(
        (o) => (selectedColorIds.length === 0 || (o.colorIds ?? []).some((c) => selectedColorIds.includes(c))) && (selectedFabricNames.length === 0 || selectedFabricNames.includes(o.fabricType ?? o.name)),
      )
    : stepOptions;
  const totalFilterCount = selectedColorIds.length + selectedFabricNames.length;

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
  const generate = async () => {
    setGenerating(true);
    setViews([]);
    await generateKurtiPreview(selections, measurement, (result) => {
      setViews((prev) => [...prev, result]);
    });
    setGenerating(false);
  };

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
        <ReviewStep selections={selections} measurement={measurement} onEditStep={editStep} onBack={() => navigate(-1)} generating={generating} views={views} onGenerate={generate} />
      ) : isMeasurementStep ? (
        <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 20 }}>
          <Txt style={{ fontSize: 13, color: ink(0.6), marginBottom: 16 }}>{t('kurtiMeasureIntro')}</Txt>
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
          <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
            {isFabricStep && materialStatus !== 'ready' ? (
              <View style={{ alignItems: 'center', paddingVertical: 48, gap: 12 }}>
                <Txt style={{ textAlign: 'center', color: ink(0.55), fontSize: 14 }}>
                  {materialStatus === 'loading' ? 'Loading the latest materials…' : 'We couldn’t load the latest materials. Please check your connection.'}
                </Txt>
                {materialStatus === 'unavailable' && <Button onPress={() => void refreshMaterials()}>Try again</Button>}
              </View>
            ) : (
            <Grid cols={2} gap={14}>
              {visibleOptions.map((option) => (
                <OptionCard key={option.id} option={option} selected={pendingOptionId === option.id} onSelect={() => setPendingOptionId(option.id)} />
              ))}
            </Grid>
            )}
            {isFabricStep && materialStatus === 'ready' && visibleOptions.length === 0 && <Txt style={{ textAlign: 'center', color: ink(0.4), fontSize: 14, paddingVertical: 40 }}>{t('fabricNoColorMatch')}</Txt>}
          </ScrollView>
          <Button fullWidth disabled={!pendingOptionId} onPress={confirmStep} style={{ marginTop: 20 }}>
            {pendingOptionId ? (() => {
              const chosen = stepOptions.find((o) => o.id === pendingOptionId);
              return chosen ? `${t('kurtiConfirmPrefix')} ${displayLabel(chosen)}` : t('kurtiSelectOption');
            })() : t('kurtiSelectOption')}
          </Button>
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
}: {
  selections: Record<string, CustomOption>;
  measurement: MeasurementMethod | null;
  onEditStep: (i: number) => void;
  onBack: () => void;
  generating: boolean;
  views: AngleResult[];
  onGenerate: () => void;
}) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { addToCart, selectDesign, isInCart } = useCart();
  const { isMaterialAvailable, ensureInStock } = useMaterials();
  const [addedDesign, setAddedDesign] = useState<Design | null>(null);
  const measurementOption = measurementOptionFor(measurement);
  const fabricId = selections['fabric']?.materialId;
  // The chosen material may have sold out (or been removed) since it was picked.
  const fabricGone = !!fabricId && !isMaterialAvailable(fabricId);
  const makeDesign = () =>
    buildCustomDesign('Kurti', `Custom ${selections['silhouette']?.name ?? 'Kurti'}`, [
      ...kurtiSteps.map((step) => ({ label: step.title, value: selections[step.key] ? displayLabel(selections[step.key]) : '—', image: selections[step.key]?.image, materialId: selections[step.key]?.materialId })),
      { label: t('kurtiMeasurementsTitle'), value: measurementOption?.title ?? '—' },
    ], views);
  if (views.length > 0 || generating) {
    return (
      <GeneratedLookGallery
        views={views}
        generating={generating}
        garmentName={selections['silhouette']?.name ?? 'Custom Kurti'}
        onRegenerate={() => { setAddedDesign(null); onGenerate(); }}
        onBack={onBack}
        backLabel={t('kurtiBackToCustomKurti')}
        onOrder={async () => { if (!(await ensureInStock(fabricId))) return; selectDesign(addedDesign ?? makeDesign()); navigate('/serviceability'); }}
        onAddToCart={async () => { if (!(await ensureInStock(fabricId))) return; const d = makeDesign(); addToCart(d); setAddedDesign(d); }}
        inCart={!!addedDesign && isInCart(addedDesign.id)}
        onViewCart={() => navigate('/cart')}
      />
    );
  }
  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 32, gap: 12 }}>
      {kurtiSteps.map((step, i) => (
        <SelectionSummaryRow key={step.key} title={step.title} valueLabel={selections[step.key] ? displayLabel(selections[step.key]) : '—'} image={selections[step.key]?.image} onEdit={() => onEditStep(i)} />
      ))}
      <SelectionSummaryRow title={t('kurtiMeasurementsTitle')} valueLabel={measurementOption?.title ?? '—'} icon={<Sparkles size={18} color={C.royal} />} onEdit={() => onEditStep(MEASUREMENT_INDEX)} />
      {fabricGone && (
        <View style={{ borderRadius: 14, backgroundColor: 'rgba(239,68,68,0.08)', borderWidth: 1, borderColor: 'rgba(239,68,68,0.3)', padding: 12 }}>
          <Txt style={{ fontSize: 12, color: C.red, lineHeight: 18 }}>
            {selections['fabric']?.name ?? 'The chosen material'} is no longer available. Tap “Edit” on the fabric above and pick another material.
          </Txt>
        </View>
      )}
      <Button fullWidth disabled={fabricGone} style={{ marginTop: 8 }} onPress={onGenerate}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Wand2 size={16} color={C.royalDark} />
          <Txt style={{ fontSize: 15, fontWeight: '600' }}>{t('kurtiGenerateLook')}</Txt>
        </View>
      </Button>
    </ScrollView>
  );
}