// LOCATION: src/pages/customize/CustomBlouseFlow.tsx   (REPLACE the existing file)
import React, { useMemo, useState } from 'react';
import { Check, ChevronLeft, Sparkles, SlidersHorizontal, Wand2 } from 'lucide-react-native';
import { Pressable, ScrollView, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { blouseWorkTypes, measurementOptions, measurementOptionFor, generateBlousePreview, buildCustomDesign, type BlouseWorkType, type FabricOption, type MeasurementMethod, type AngleResult } from '../../data/customize';
import { ColorFilterSheet } from '../../components/catalog';
import { OptionCard, MeasurementMethodTile, SelectionSummaryRow, WorkTypeCarousel, GeneratedLookGallery, StepProgress } from '../../components/customize';
import { useCart } from '../../contexts/CartContext';
import { useMaterials } from '../../contexts/MaterialContext';
import { materialToOption } from '../../lib/materialCatalogue';
import type { Design } from '../../types';
import { useLanguage } from '../../contexts/LanguageContext';
import { useNavigate } from '../../nav/router';
import { C, gld, ink, shadow } from '../../theme';
import { Button, GoldText, Grid, Txt } from '../../ui';

const STEP_WORK_TYPE = 0;
const STEP_FABRIC = 1;
const STEP_MEASUREMENT = 2;
const STEP_REVIEW = 3;
const TOTAL_STEPS = 4;

export default function CustomBlouseFlow() {
  const navigate = useNavigate();
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const [stepIndex, setStepIndex] = useState(STEP_WORK_TYPE);
  const [workType, setWorkType] = useState<BlouseWorkType | null>(null);
  const [pendingWorkTypeId, setPendingWorkTypeId] = useState<string | null>(null);
  const [fabric, setFabric] = useState<FabricOption | null>(null);
  const [pendingFabricId, setPendingFabricId] = useState<string | null>(null);
  const [measurement, setMeasurement] = useState<MeasurementMethod | null>(null);
  const [pendingMeasurement, setPendingMeasurement] = useState<MeasurementMethod | null>(null);
  const [generating, setGenerating] = useState(false);
  const [views, setViews] = useState<AngleResult[]>([]);
  const [selectedColorIds, setSelectedColorIds] = useState<string[]>([]);
  const [selectedFabricNames, setSelectedFabricNames] = useState<string[]>([]);
  const [colorSheetOpen, setColorSheetOpen] = useState(false);
  const { materials, status: materialStatus, refresh: refreshMaterials } = useMaterials();
  const materialOptions = useMemo(() => materials.map(materialToOption), [materials]);
  // Materials suited to the chosen work type — always from the live Admin catalogue.
  const fabricsForWork = (wt: BlouseWorkType): FabricOption[] => materialOptions.filter((o) => !!o.fabricId && wt.fabricIds.includes(o.fabricId));

  const toggleColor = (id: string) => setSelectedColorIds((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));
  const toggleFabricName = (name: string) => setSelectedFabricNames((prev) => (prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]));

  const confirmWorkType = () => {
    if (!pendingWorkTypeId) return;
    const wt = blouseWorkTypes.find((w) => w.id === pendingWorkTypeId)!;
    setWorkType(wt);
    setFabric(null);
    setPendingFabricId(null);
    setPendingWorkTypeId(null);
    setSelectedColorIds([]);
    setSelectedFabricNames([]);
    setStepIndex(STEP_FABRIC);
  };
  const confirmFabric = () => {
    if (!pendingFabricId || !workType) return;
    const f = fabricsForWork(workType).find((fab) => fab.id === pendingFabricId);
    if (!f || f.unavailable) return;
    setFabric(f);
    setPendingFabricId(null);
    setStepIndex(STEP_MEASUREMENT);
  };
  const confirmMeasurement = () => {
    if (!pendingMeasurement) return;
    setMeasurement(pendingMeasurement);
    setStepIndex(STEP_REVIEW);
  };
  const goBack = () => {
    if (stepIndex === STEP_WORK_TYPE) {
      navigate(-1);
      return;
    }
    setPendingWorkTypeId(null);
    setPendingFabricId(null);
    setPendingMeasurement(null);
    setStepIndex((i) => i - 1);
  };
  const editStep = (index: number) => {
    setPendingWorkTypeId(null);
    setPendingFabricId(null);
    setPendingMeasurement(null);
    setStepIndex(index);
  };
  const generate = async () => {
    if (!workType || !fabric) return;
    setGenerating(true);
    setViews([]);
    await generateBlousePreview(workType, fabric, measurement, (result) => {
      setViews((prev) => [...prev, result]);
    });
    setGenerating(false);
  };

  const gem = workType?.gemColor ?? '#d4a661';
  const title = stepIndex === STEP_WORK_TYPE ? t('blouseChooseWork') : stepIndex === STEP_FABRIC ? t('blouseChooseFabric') : stepIndex === STEP_MEASUREMENT ? t('kurtiMeasurementsTitle') : t('blouseReview');

  return (
    <View style={{ flex: 1, backgroundColor: C.ivory, paddingTop: insets.top }}>
      <StatusBar style="dark" />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 8, paddingVertical: 12, backgroundColor: 'rgba(253,246,236,0.95)', borderBottomWidth: 1, borderBottomColor: gld(0.15) }}>
        <Pressable onPress={goBack} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#fff', borderWidth: 1, borderColor: gld(0.3), alignItems: 'center', justifyContent: 'center' }}>
          <ChevronLeft size={18} color={C.royal} />
        </Pressable>
        <GoldText display numberOfLines={1} style={{ fontSize: 17, fontWeight: '700' }}>{title}</GoldText>
      </View>
      <StepProgress total={TOTAL_STEPS} activeCount={stepIndex + 1} />

      {stepIndex === STEP_WORK_TYPE && (
        <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 20 }}>
          <Txt style={{ fontSize: 13, color: ink(0.6), marginBottom: 12 }}>{t('blouseTapPhoto')}</Txt>
          <ScrollView contentContainerStyle={{ gap: 16 }}>
            {blouseWorkTypes.map((wt) => {
              const selected = pendingWorkTypeId === wt.id;
              return (
                <View key={wt.id} style={[{ borderRadius: 20, overflow: 'hidden', backgroundColor: '#fff' }, selected ? { borderWidth: 3, borderColor: wt.gemColor, ...shadow(10, wt.gemColor, 0.5) } : shadow(6, C.royal, 0.16)]}>
                  <View style={{ height: 190 }}>
                    <WorkTypeCarousel images={wt.images} name={wt.name} />
                  </View>
                  <Pressable onPress={() => setPendingWorkTypeId(wt.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 14, backgroundColor: selected ? `${wt.gemColor}1f` : '#fff' }}>
                    <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: wt.gemColor }} />
                    <Txt style={{ flex: 1, fontSize: 15, fontWeight: '800' }}>{wt.name}</Txt>
                    <View style={{ borderRadius: 999, overflow: 'hidden' }}>
                      <LinearGradient
                        colors={selected ? [wt.gemColor, C.royal] : ['#e8c68c', '#d4a661', '#b98a46']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8 }}
                      >
                        {selected && <Check size={13} color="#fff" />}
                        <Txt style={{ fontSize: 11, fontWeight: '800', color: selected ? '#fff' : '#3b0a45' }}>{selected ? t('blouseSelected') : t('blouseSelectThisWork')}</Txt>
                      </LinearGradient>
                    </View>
                  </Pressable>
                </View>
              );
            })}
          </ScrollView>
          <Button fullWidth disabled={!pendingWorkTypeId} onPress={confirmWorkType} style={{ marginTop: 20 }}>
            {pendingWorkTypeId ? `${t('kurtiConfirmPrefix')} ${blouseWorkTypes.find((w) => w.id === pendingWorkTypeId)?.name}` : t('blouseSelectWorkStyle')}
          </Button>
        </View>
      )}

      {stepIndex === STEP_FABRIC && workType && (() => {
        const fabricOptions = fabricsForWork(workType);
        const fabricNameOptions = Array.from(new Set(fabricOptions.map((f) => f.fabricType ?? f.name))).map((name) => ({ id: name, name }));
        const visibleFabrics = fabricOptions.filter(
          (f) => (selectedColorIds.length === 0 || (f.colorIds ?? []).some((c) => selectedColorIds.includes(c))) && (selectedFabricNames.length === 0 || selectedFabricNames.includes(f.fabricType ?? f.name)),
        );
        const totalFilterCount = selectedColorIds.length + selectedFabricNames.length;
        return (
          <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 20 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <Txt style={{ fontSize: 13, color: ink(0.6), flex: 1 }}>
                {t('blouseFabricsSuited')} <Txt style={{ fontWeight: '700', color: gem }}>{workType.name}</Txt>
              </Txt>
              <Pressable onPress={() => setColorSheetOpen(true)} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: gem, alignItems: 'center', justifyContent: 'center' }}>
                <SlidersHorizontal size={14} color="#fff" />
                {totalFilterCount > 0 && (
                  <View style={{ position: 'absolute', top: -4, right: -4, minWidth: 16, height: 16, borderRadius: 8, paddingHorizontal: 3, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center' }}>
                    <Txt style={{ fontSize: 9, fontWeight: '700', color: C.royalDark }}>{totalFilterCount}</Txt>
                  </View>
                )}
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
              {materialStatus !== 'ready' ? (
                <View style={{ alignItems: 'center', paddingVertical: 48, gap: 12 }}>
                  <Txt style={{ textAlign: 'center', color: ink(0.55), fontSize: 14 }}>
                    {materialStatus === 'loading' ? 'Loading the latest materials…' : 'We couldn’t load the latest materials. Please check your connection.'}
                  </Txt>
                  {materialStatus === 'unavailable' && <Button onPress={() => void refreshMaterials()}>Try again</Button>}
                </View>
              ) : (
              <Grid cols={2} gap={14}>
                {visibleFabrics.map((f) => (
                  <OptionCard key={f.id} option={f} selected={pendingFabricId === f.id} onSelect={() => setPendingFabricId(f.id)} accent={gem} />
                ))}
              </Grid>
              )}
              {materialStatus === 'ready' && visibleFabrics.length === 0 && <Txt style={{ textAlign: 'center', color: ink(0.4), fontSize: 14, paddingVertical: 40 }}>{t('fabricNoColorMatch')}</Txt>}
            </ScrollView>
            <Button fullWidth disabled={!pendingFabricId} onPress={confirmFabric} style={{ marginTop: 20 }}>
              {pendingFabricId ? `${t('kurtiConfirmPrefix')} ${fabricOptions.find((f) => f.id === pendingFabricId)?.name}` : t('blouseSelectFabric')}
            </Button>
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
      })()}

      {stepIndex === STEP_MEASUREMENT && (
        <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 20 }}>
          <Txt style={{ fontSize: 13, color: ink(0.6), marginBottom: 16 }}>{t('blouseMeasureIntro')}</Txt>
          <ScrollView contentContainerStyle={{ gap: 12 }}>
            {measurementOptions.map((opt) => (
              <MeasurementMethodTile key={opt.method} option={opt} selected={pendingMeasurement === opt.method} onSelect={() => setPendingMeasurement(opt.method)} accent={gem} />
            ))}
          </ScrollView>
          <Button fullWidth disabled={!pendingMeasurement} onPress={confirmMeasurement} style={{ marginTop: 20 }}>
            {pendingMeasurement ? t('kurtiConfirmContinue') : t('kurtiSelectHowMeasure')}
          </Button>
        </View>
      )}

      {stepIndex === STEP_REVIEW && workType && fabric && (
        <BlouseReviewStep workType={workType} fabric={fabric} measurement={measurement} onEditStep={editStep} onBack={() => navigate(-1)} generating={generating} views={views} onGenerate={generate} />
      )}
    </View>
  );
}

function BlouseReviewStep({
  workType,
  fabric,
  measurement,
  onEditStep,
  onBack,
  generating,
  views,
  onGenerate,
}: {
  workType: BlouseWorkType;
  fabric: FabricOption;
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
  const fabricGone = !!fabric.materialId && !isMaterialAvailable(fabric.materialId);
  const gem = workType.gemColor;
  const makeDesign = () =>
    buildCustomDesign('Blouse', `Custom ${workType.name} Blouse`, [
      { label: t('blouseWorkType'), value: workType.name, image: workType.images[0] },
      { label: t('blouseFabric'), value: fabric.name, image: fabric.image, materialId: fabric.materialId },
      { label: t('kurtiMeasurementsTitle'), value: measurementOption?.title ?? '—' },
    ], views);
  if (views.length > 0 || generating) {
    return (
      <GeneratedLookGallery
        views={views}
        generating={generating}
        garmentName={`${workType.name} Blouse`}
        accent={gem}
        onRegenerate={() => { setAddedDesign(null); onGenerate(); }}
        onBack={onBack}
        backLabel={t('blouseBackToCustomBlouse')}
        onOrder={async () => { if (!(await ensureInStock(fabric.materialId))) return; selectDesign(addedDesign ?? makeDesign()); navigate('/serviceability'); }}
        onAddToCart={async () => { if (!(await ensureInStock(fabric.materialId))) return; const d = makeDesign(); addToCart(d); setAddedDesign(d); }}
        inCart={!!addedDesign && isInCart(addedDesign.id)}
        onViewCart={() => navigate('/cart')}
      />
    );
  }
  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 32, gap: 12 }}>
      <SelectionSummaryRow title={t('blouseWorkType')} valueLabel={workType.name} image={workType.images[0]} onEdit={() => onEditStep(STEP_WORK_TYPE)} />
      <SelectionSummaryRow title={t('blouseFabric')} valueLabel={fabric.name} image={fabric.image} onEdit={() => onEditStep(STEP_FABRIC)} />
      <SelectionSummaryRow title={t('kurtiMeasurementsTitle')} valueLabel={measurementOption?.title ?? '—'} icon={<Sparkles size={18} color={C.royal} />} onEdit={() => onEditStep(STEP_MEASUREMENT)} />
      {fabricGone && (
        <View style={{ borderRadius: 14, backgroundColor: 'rgba(239,68,68,0.08)', borderWidth: 1, borderColor: 'rgba(239,68,68,0.3)', padding: 12 }}>
          <Txt style={{ fontSize: 12, color: C.red, lineHeight: 18 }}>{fabric.name} is no longer available. Tap “Edit” on the fabric above and pick another material.</Txt>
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