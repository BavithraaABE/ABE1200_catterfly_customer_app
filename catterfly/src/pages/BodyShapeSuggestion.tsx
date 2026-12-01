import React, { useEffect, useMemo, useState } from 'react';
import { Check, Info, Sparkles, UserRound } from 'lucide-react-native';
import { Pressable, TextInput, View } from 'react-native';
import { Page } from '../components/layout';
import { useMeasurement } from '../contexts/MeasurementContext';
import { useUser } from '../contexts/UserContext';
import type { BodyShapeCategory, Measurement } from '../types';
import { C, gld, ink, roy } from '../theme';
import { Badge, Button, Card, Txt } from '../ui';

const SHAPES: Exclude<BodyShapeCategory, 'Not applicable'>[] = [
  'Hourglass', 'Pear / Triangle', 'Apple / Round', 'Rectangle', 'Inverted Triangle',
];

const RECOMMENDATIONS: Record<Exclude<BodyShapeCategory, 'Not applicable'>, { cuts: string[]; styles: string[] }> = {
  'Hourglass': {
    cuts: ['Wrap and shaped-waist cuts', 'Princess seams or gentle waist shaping', 'Balanced fitted silhouettes'],
    styles: ['V-neck or sweetheart necklines', 'Defined waistlines', 'Blouses and tops with proportionate sleeve volume'],
  },
  'Pear / Triangle': {
    cuts: ['A-line and gently flared cuts', 'Structured or embellished upper-garment details', 'Comfortable, clean-fall lower silhouettes'],
    styles: ['Boat, square or wider necklines', 'Sleeve and shoulder details if desired', 'Darker or simpler lower-garment styling'],
  },
  'Apple / Round': {
    cuts: ['Relaxed straight or gently A-line cuts', 'Soft draping without tight waist shaping', 'Comfort-focused silhouettes with room through the midsection'],
    styles: ['Open necklines such as V or scoop', 'Vertical panels or subtle lengthwise details', 'Fluid fabrics and adjustable fits'],
  },
  'Rectangle': {
    cuts: ['Panelled or layered cuts', 'Peplum or gently flared shapes', 'Optional waist definition through seams or belts'],
    styles: ['Boat, sweetheart or scoop necklines', 'Ruffles, gathers or texture where preferred', 'Colour-blocking or placement details'],
  },
  'Inverted Triangle': {
    cuts: ['Simple upper-garment cuts with softer shoulder details', 'A-line or flared lower silhouettes', 'Balanced proportions through the overall outfit'],
    styles: ['V-neck or scoop necklines', 'Less shoulder emphasis if preferred', 'Details, prints or volume on the lower garment'],
  },
};

function latestApprovedValues(measurements: Measurement[]) {
  const approved = measurements
    .filter((m) => m.approvalStatus !== 'pending_review' && m.approvalStatus !== 'rejected')
    .sort((a, b) => new Date(b.submittedAt ?? 0).getTime() - new Date(a.submittedAt ?? 0).getTime());
  const values: Record<string, number> = {};
  const sourceIds: string[] = [];
  for (const m of approved) {
    let contributed = false;
    for (const key of ['bust', 'waist', 'hip']) {
      if (values[key] === undefined && Number.isFinite(Number(m.values?.[key])) && Number(m.values[key]) > 0) {
        values[key] = Number(m.values[key]);
        contributed = true;
      }
    }
    if (contributed) sourceIds.push(m.id);
    if (values.bust !== undefined && values.waist !== undefined && values.hip !== undefined) break;
  }
  return { values, sourceIds };
}

/** Conservative proportion-based prototype. It uses bust/waist/hip only, never height or weight. */
function estimateShape(v: Record<string, number>): Exclude<BodyShapeCategory, 'Not applicable'> | null {
  const bust = v.bust;
  const waist = v.waist;
  const hip = v.hip;
  if (![bust, waist, hip].every((n) => Number.isFinite(n) && n > 0)) return null;
  const largest = Math.max(bust, hip);
  const smallest = Math.min(bust, hip);
  const bustHipGap = Math.abs(bust - hip) / largest;
  if (waist <= bust * 0.75 && waist <= hip * 0.75 && bustHipGap <= 0.05) return 'Hourglass';
  if (waist >= bust * 0.9 && waist >= hip * 0.9) return 'Apple / Round';
  if (hip >= bust * 1.05) return 'Pear / Triangle';
  if (bust >= hip * 1.05) return 'Inverted Triangle';
  if (bustHipGap <= 0.05 && waist > smallest * 0.75) return 'Rectangle';
  return null;
}

function Choice({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={{ paddingHorizontal: 13, paddingVertical: 10, borderRadius: 999, borderWidth: 1, borderColor: selected ? C.gold : roy(0.16), backgroundColor: selected ? gld(0.16) : '#fff', marginRight: 8, marginBottom: 8 }}>
      <Txt style={{ color: selected ? C.goldDark : ink(0.72), fontSize: 12, fontWeight: selected ? '600' : '400' }}>{label}</Txt>
    </Pressable>
  );
}

export default function BodyShapeSuggestion() {
  const { user, updateUser } = useUser();
  const { savedMeasurements } = useMeasurement();
  const [message, setMessage] = useState('');
  const [editing, setEditing] = useState(false);
  const [choice, setChoice] = useState<BodyShapeCategory | null>(null);
  const measurementSet = useMemo(() => latestApprovedValues(savedMeasurements), [savedMeasurements]);
  // Editable values are local to this estimate screen; they never overwrite tailoring measurements.
  const [estimateInputs, setEstimateInputs] = useState<Record<'bust' | 'waist' | 'hip', string>>({
    bust: '',
    waist: '',
    hip: '',
  });

  useEffect(() => {
    setEstimateInputs({
      bust: measurementSet.values.bust === undefined ? '' : String(measurementSet.values.bust),
      waist: measurementSet.values.waist === undefined ? '' : String(measurementSet.values.waist),
      hip: measurementSet.values.hip === undefined ? '' : String(measurementSet.values.hip),
    });
  }, [measurementSet]);
  const savedProfile = user.bodyShapeProfile;
  const currentShape = savedProfile?.category;
  const recommendationShape = currentShape && currentShape !== 'Not applicable' ? currentShape : null;

  const parsedEstimateInputs = {
    bust: Number(estimateInputs.bust),
    waist: Number(estimateInputs.waist),
    hip: Number(estimateInputs.hip),
  };
  const estimateInputsValid = (['bust', 'waist', 'hip'] as const).every(
    (key) => estimateInputs[key].trim() !== '' && Number.isFinite(parsedEstimateInputs[key]) && parsedEstimateInputs[key] > 0
  );

  const generate = () => {
    if (!estimateInputsValid) {
      setMessage('Enter a valid positive value in inches for Bust, Waist and Hip before generating the suggestion.');
      return;
    }
    const result = estimateShape(parsedEstimateInputs);
    if (!result) {
      setMessage('We need approved Bust, Waist and Hip measurements before suggesting a body shape. Add or update these in Garment Measurements, then try again.');
      return;
    }
    const now = new Date().toISOString();
    updateUser({ bodyShapeProfile: {
      category: result,
      estimatedCategory: result,
      status: 'ai_suggested',
      generatedAt: now,
      sourceMeasurementIds: measurementSet.sourceIds,
      method: 'measurement_heuristic_v1',
      inputValues: parsedEstimateInputs,
    } });
    setChoice(result);
    setEditing(true);
    setMessage('Your measurement-based suggestion is ready. Review it and confirm, correct, or choose not applicable.');
  };

  const beginReview = () => {
    setChoice(savedProfile?.category ?? null);
    setEditing(true);
    setMessage('Choose the category that feels right, or select Not applicable.');
  };

  const saveChoice = () => {
    if (!choice) return;
    const now = new Date().toISOString();
    const estimated = savedProfile?.estimatedCategory;
    const status = choice === 'Not applicable' ? 'not_applicable' : choice === estimated ? 'customer_confirmed' : 'customer_corrected';
    updateUser({ bodyShapeProfile: {
      category: choice,
      estimatedCategory: estimated,
      status,
      generatedAt: savedProfile?.generatedAt ?? now,
      reviewedAt: now,
      sourceMeasurementIds: savedProfile?.sourceMeasurementIds ?? measurementSet.sourceIds,
      method: 'measurement_heuristic_v1',
      inputValues: savedProfile?.inputValues ?? parsedEstimateInputs,
    } });
    setEditing(false);
    setMessage('Your body-shape preference has been saved. It does not change any tailoring measurements.');
  };

  const missing = (['bust', 'waist', 'hip'] as const).filter((key) => estimateInputs[key].trim() === '' || !Number.isFinite(Number(estimateInputs[key])) || Number(estimateInputs[key]) <= 0);
  const recs = recommendationShape ? RECOMMENDATIONS[recommendationShape] : null;

  return (
    <Page title="Body Shape Suggestion" contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 40 }}>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: gld(0.16), alignItems: 'center', justifyContent: 'center' }}>
            <Sparkles size={20} color={C.goldDark} />
          </View>
          <View style={{ flex: 1 }}>
            <Txt display style={{ fontSize: 17, fontWeight: '600' }}>Optional body-shape estimate</Txt>
            <Txt style={{ fontSize: 11, color: ink(0.48), marginTop: 3 }}>A styling suggestion based on your saved measurements</Txt>
          </View>
          <Badge tone="gold">Optional</Badge>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8, backgroundColor: roy(0.045), padding: 12, borderRadius: 12, marginTop: 14 }}>
          <Info size={15} color={C.royal} />
          <Txt style={{ flex: 1, fontSize: 11, lineHeight: 17, color: ink(0.66) }}>This is an approximate style suggestion, not a medical or definitive body classification. You can correct it or choose Not applicable at any time.</Txt>
        </View>
      </Card>

      <Card style={{ marginTop: 14 }}>
        <Txt display style={{ fontSize: 16, fontWeight: '600' }}>Measurement readiness</Txt>
        <Txt style={{ fontSize: 12, color: ink(0.5), marginTop: 4 }}>Enter or edit Bust, Waist and Hip in inches. Existing approved values are filled in automatically when available.</Txt>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
          {(['bust', 'waist', 'hip'] as const).map((key) => {
            const valid = estimateInputs[key].trim() !== '' && Number.isFinite(Number(estimateInputs[key])) && Number(estimateInputs[key]) > 0;
            return <View key={key} style={{ flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 9, borderWidth: 1, borderColor: valid ? gld(0.65) : roy(0.2) }}>
              <Txt style={{ fontSize: 10, color: ink(0.48), textTransform: 'uppercase', marginBottom: 6 }}>{key} (in)</Txt>
              <TextInput
                value={estimateInputs[key]}
                onChangeText={(value) => setEstimateInputs((current) => ({ ...current, [key]: value.replace(/[^0-9.]/g, '') }))}
                keyboardType="decimal-pad"
                placeholder="Enter inches"
                placeholderTextColor={ink(0.32)}
                selectTextOnFocus
                style={{ padding: 0, margin: 0, minHeight: 30, color: ink(0.9), fontSize: 16, fontWeight: '600' }}
                accessibilityLabel={`${key} measurement in inches for body shape estimate`}
              />
              <Txt style={{ fontSize: 9, color: valid ? C.goldDark : ink(0.4), marginTop: 3 }}>{valid ? 'Ready' : 'Required'}</Txt>
            </View>;
          })}
        </View>
        <Txt style={{ fontSize: 10, color: ink(0.45), lineHeight: 15, marginTop: 9 }}>You can tap any value and change it. These entries are used only for the body-shape suggestion; they do not update your saved tailoring measurements or order measurements.</Txt>
        {missing.length > 0 && <Txt style={{ fontSize: 11, color: C.blush, marginTop: 10 }}>Enter a valid value for: {missing.map((x) => x[0].toUpperCase() + x.slice(1)).join(', ')}.</Txt>}
        <Button fullWidth disabled={!estimateInputsValid} style={{ marginTop: 16 }} onPress={generate}>
          <Sparkles size={16} color={C.royalDark} />
          {savedProfile ? 'Update estimate' : 'Estimate my body shape'}
        </Button>
      </Card>

      {savedProfile && (
        <Card style={{ marginTop: 14 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Txt display style={{ fontSize: 16, fontWeight: '600' }}>Your profile suggestion</Txt>
            <Badge tone={savedProfile.status === 'ai_suggested' ? 'gold' : 'royal'}>{savedProfile.status === 'ai_suggested' ? 'Estimated suggestion' : savedProfile.status === 'customer_corrected' ? 'Customer corrected' : savedProfile.status === 'not_applicable' ? 'Not applicable' : 'Customer confirmed'}</Badge>
          </View>
          <Txt display style={{ fontSize: 24, fontWeight: '600', marginTop: 12 }}>{savedProfile.category}</Txt>
          {savedProfile.estimatedCategory && savedProfile.category !== savedProfile.estimatedCategory && <Txt style={{ fontSize: 11, color: ink(0.48), marginTop: 4 }}>Original estimate: {savedProfile.estimatedCategory}</Txt>}
          <Txt style={{ fontSize: 11, color: ink(0.45), marginTop: 6 }}>Estimated: {new Date(savedProfile.generatedAt).toLocaleString('en-IN')}</Txt>
          {savedProfile.reviewedAt && <Txt style={{ fontSize: 11, color: ink(0.45), marginTop: 3 }}>Reviewed: {new Date(savedProfile.reviewedAt).toLocaleString('en-IN')}</Txt>}
          <Button variant="outline" fullWidth style={{ marginTop: 14 }} onPress={beginReview}>Review or correct suggestion</Button>
        </Card>
      )}

      {editing && (
        <Card style={{ marginTop: 14 }}>
          <Txt display style={{ fontSize: 16, fontWeight: '600' }}>Review your body shape</Txt>
          <Txt style={{ fontSize: 11, color: ink(0.48), marginTop: 4 }}>Select the suggestion you want shown on your profile.</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 14 }}>
            {SHAPES.map((shape) => <Choice key={shape} label={shape} selected={choice === shape} onPress={() => setChoice(shape)} />)}
            <Choice label="Not applicable" selected={choice === 'Not applicable'} onPress={() => setChoice('Not applicable')} />
          </View>
          <Button fullWidth disabled={!choice} onPress={saveChoice} style={{ marginTop: 8 }}>
            <Check size={16} color={C.royalDark} /> Save my choice
          </Button>
        </Card>
      )}

      {recs && (
        <Card style={{ marginTop: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <UserRound size={17} color={C.goldDark} />
            <Txt display style={{ fontSize: 16, fontWeight: '600' }}>Style ideas for {recommendationShape}</Txt>
          </View>
          <Txt style={{ fontSize: 11, color: ink(0.48), marginTop: 5 }}>Optional ideas only. Choose what you like; fit and tailoring remain based on your actual measurements.</Txt>
          {recs.cuts.map((item) => <View key={item} style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}><Check size={14} color={C.goldDark} /><Txt style={{ flex: 1, fontSize: 12, color: ink(0.72), lineHeight: 18 }}>{item}</Txt></View>)}
          <Txt style={{ fontSize: 12, fontWeight: '600', color: C.royalDark, marginTop: 16 }}>Garment and design suggestions</Txt>
          {recs.styles.map((item) => <View key={item} style={{ flexDirection: 'row', gap: 8, marginTop: 9 }}><Check size={14} color={C.goldDark} /><Txt style={{ flex: 1, fontSize: 12, color: ink(0.72), lineHeight: 18 }}>{item}</Txt></View>)}
        </Card>
      )}

      {!!message && <Txt style={{ fontSize: 11, color: ink(0.58), lineHeight: 17, marginTop: 14, paddingHorizontal: 4 }}>{message}</Txt>}
      <Txt style={{ fontSize: 10, color: ink(0.38), lineHeight: 16, marginTop: 16, paddingHorizontal: 4 }}>Your body-shape suggestion is stored separately from tailoring measurements. It never changes bust, waist, hip, sleeve, length or any other order measurement. This prototype uses a conservative measurement-proportion rule set; connect CATTERFLY's approved AI service for production AI inference.</Txt>
    </Page>
  );
}
