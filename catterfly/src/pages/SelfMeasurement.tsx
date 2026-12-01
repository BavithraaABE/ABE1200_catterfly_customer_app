// LOCATION: src/pages/SelfMeasurement.tsx   (REPLACE the existing file)
// CHANGE: validated Self Measurement.
//   * category-wise guide (garment picker -> step-by-step points, each with its visual reference + instructions)
//   * manual entry in inches OR centimetres (0.1 precision, accurate conversion; stored in inches against the Customer ID)
//   * every field has configurable min / max (src/lib/measurementRules.ts <- Admin Panel): values above the max cannot be typed,
//     values below the min / missing are highlighted with a correction message, all checked in real time
//   * unusual values and values inconsistent with related measurements are FLAGGED (never changed); the customer must verify them
//   * review screen: every row can be corrected before the final save; "Confirm & Save" stays disabled until every mandatory
//     measurement passes validation and every flagged one is verified
//   (earlier) when opened from an order, "Measurements Saved" has "Continue with my order" -> Order Review -> Checkout.
import React, { useMemo, useState } from 'react';
import { Check, CheckCircle2, Info, Pencil, Plus, Video, XCircle } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Page } from '../components/layout';
import { ERROR_RED, ValidatedMeasurementInput } from '../components/ValidatedMeasurementInput';
import { GarmentTypeSelect, GarmentPointIllustration, MeasurementGuideDiagram, GuideImageModal, SizeChartModal } from '../components/measurement';
import { fieldsByGarment, garmentInfo } from '../data/measurementFields';
import { pointInstructions } from '../data/measurementGuideExtras';
import { fmt, ruleFor, showValue, useMeasurementRules, validateAll, type Unit } from '../lib/measurementRules';
import { useMeasurement } from '../contexts/MeasurementContext';
import { useCart } from '../contexts/CartContext';
import { useUser } from '../contexts/UserContext';
import { useLanguage } from '../contexts/LanguageContext';
import type { GarmentType } from '../types';
import { useLocation, useNavigate } from '../nav/router';
import { C, ink, roy, shadow } from '../theme';
import { Button, Txt } from '../ui';

function UnitToggle({ unit, onChange }: { unit: Unit; onChange: (u: Unit) => void }) {
  return (
    <View style={{ flexDirection: 'row', alignSelf: 'center', borderRadius: 999, backgroundColor: roy(0.06), padding: 3 }}>
      {(['in', 'cm'] as Unit[]).map((u) => (
        <Pressable
          key={u}
          onPress={() => onChange(u)}
          accessibilityRole="button"
          accessibilityLabel={u === 'in' ? 'Inches' : 'Centimetres'}
          style={{ paddingHorizontal: 18, paddingVertical: 7, borderRadius: 999, backgroundColor: unit === u ? C.royal : 'transparent' }}
        >
          <Txt style={{ fontSize: 12, fontWeight: '700', color: unit === u ? C.goldLight : ink(0.55) }}>{u === 'in' ? 'Inches' : 'Centimetres'}</Txt>
        </Pressable>
      ))}
    </View>
  );
}

export default function SelfMeasurement() {
  const navigate = useNavigate();
  const location = useLocation();
  const { saveSelfMeasurement, getMeasurementsByGarment, confirmMeasurement } = useMeasurement();
  const { selectedDesign, setMeasurementOption } = useCart();
  const { user } = useUser();
  const { t } = useLanguage();
  const rules = useMeasurementRules();
  const navState = location.state as { profileName?: string; garment?: GarmentType; forOrder?: boolean } | undefined;
  // true when the customer came here from an order (Measurement Choice), not from their profile
  const forOrder = !!navState?.forOrder && !!selectedDesign;
  const profileName: string | undefined = navState?.profileName;
  // when opened from a category's "Add" button the garment is already chosen
  const [garment, setGarment] = useState<GarmentType | null>(navState?.garment ?? null);
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<Record<string, number | undefined>>({}); // INCHES, whatever unit the customer types in
  const [unit, setUnit] = useState<Unit>('in');
  const [verified, setVerified] = useState<Set<string>>(new Set()); // flagged measurements the customer has confirmed
  const [editFromReview, setEditFromReview] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [showSizeChart, setShowSizeChart] = useState(false);
  const [showGuideImage, setShowGuideImage] = useState(false);

  const fields = garment ? fieldsByGarment[garment] : [];
  const field = fields[step];
  const isLast = step === fields.length - 1;

  // real-time validation of everything entered so far
  const result = useMemo(
    () => (garment ? validateAll(garment, fields, values, rules, unit) : null),
    [garment, fields, values, rules, unit],
  );
  // a flagged value is "verified" only for the exact value + warning text the customer looked at; change it and it needs re-verifying
  const sig = (key: string) => `${key}:${values[key]}:${(result?.warnings[key] ?? []).join('|')}`;
  const flaggedKeys = Object.keys(result?.warnings ?? {});
  const unverified = flaggedKeys.filter((k) => !verified.has(sig(k)));
  const canSave = !!result && result.canSubmit && unverified.length === 0;
  const stepStatus = field && result ? result.statuses[field.key] : undefined;
  const stepOk = stepStatus?.level === 'ok' || stepStatus?.level === 'warning';

  const next = () => {
    if (!stepOk) return;
    if (editFromReview || isLast) {
      setEditFromReview(false);
      setShowReview(true);
    } else {
      setStep((s) => s + 1);
    }
  };
  const back = () => {
    if (editFromReview) {
      setEditFromReview(false);
      setShowReview(true);
    } else if (step === 0) {
      setGarment(null);
      setValues({});
      setVerified(new Set());
    } else {
      setStep((s) => s - 1);
    }
  };
  const editField = (index: number) => {
    setShowReview(false);
    setEditFromReview(true);
    setStep(index);
  };
  const confirmAndSave = () => {
    if (!garment || !canSave) return; // re-checked here: nothing invalid can be submitted
    saveSelfMeasurement(values as Record<string, number>, profileName, garment); // stored in inches, against the Customer ID
    setShowReview(false);
    setIsDone(true);
  };
  const startAnother = () => {
    setValues({});
    setVerified(new Set());
    setStep(0);
    setGarment(null);
    setIsDone(false);
    // during an order, stay here so another garment (e.g. the pant) can be measured too
    if (!forOrder) navigate('/saved-measurements', { replace: true });
  };
  // Use the measurement that was just saved for this order, then carry on to Order Review -> Checkout.
  const continueOrder = () => {
    const latest = garment ? getMeasurementsByGarment(garment)[0] : undefined;
    if (latest) confirmMeasurement(latest.id);
    setMeasurementOption('self');
    navigate('/order-review', { replace: true });
  };
  const backToProfile = () => navigate('/customer-preferences', { replace: true });

  // ---------------------------------------------------------------- review / edit / confirm
  if (showReview && garment && result) {
    return (
      <Page title="Confirm Measurements" contentStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 32 }}>
        <View style={{ alignItems: 'center', marginBottom: 14 }}>
          <Txt display style={{ fontSize: 20, fontWeight: '600' }}>Review before saving</Txt>
          <Txt style={{ fontSize: 12, color: ink(0.5), textAlign: 'center', marginTop: 5, lineHeight: 18 }}>
            Check each {garmentInfo[garment].title.toLowerCase()} measurement. Tap Edit to correct any of them. Your numbers are never changed automatically.
          </Txt>
        </View>
        <View style={{ marginBottom: 14 }}><UnitToggle unit={unit} onChange={setUnit} /></View>

        <View style={{ borderRadius: 18, backgroundColor: '#fff', paddingHorizontal: 16, borderWidth: 1, borderColor: 'rgba(212,166,97,0.2)' }}>
          {fields.map((item, index) => {
            const st = result.statuses[item.key];
            const warns = result.warnings[item.key] ?? [];
            const isMissing = st.level === 'empty';
            const isError = st.level === 'error';
            const needsVerify = warns.length > 0 && !verified.has(sig(item.key));
            const isVerified = warns.length > 0 && verified.has(sig(item.key));
            return (
              <View key={item.key} style={{ paddingVertical: 13, borderBottomWidth: index === fields.length - 1 ? 0 : 1, borderBottomColor: 'rgba(59,10,69,0.07)' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <Txt style={{ fontSize: 13, fontWeight: '500' }}>{item.shortLabel}</Txt>
                    <Txt style={{ fontSize: 10, color: ink(0.42), marginTop: 2 }}>Allowed {fmt(showValue(ruleFor(rules, garment, item.key).min, unit))}–{fmt(showValue(ruleFor(rules, garment, item.key).max, unit))} {unit}</Txt>
                  </View>
                  {isMissing ? (
                    <Txt style={{ fontSize: 13, fontWeight: '700', color: ERROR_RED }}>Missing</Txt>
                  ) : (
                    <Txt style={{ fontSize: 14, fontWeight: '700', color: isError ? ERROR_RED : C.royalDark }}>{fmt(showValue(values[item.key] as number, unit))} {unit}</Txt>
                  )}
                  {isError || isMissing ? <XCircle size={16} color={ERROR_RED} /> : needsVerify ? <Info size={16} color={C.goldDark} /> : <CheckCircle2 size={16} color={C.emerald} />}
                  <Pressable onPress={() => editField(index)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Edit ${item.shortLabel}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Pencil size={13} color={C.royal} />
                    <Txt style={{ fontSize: 12, fontWeight: '700', color: C.royal }}>Edit</Txt>
                  </Pressable>
                </View>
                {(isError || isMissing) && st.message && <Txt style={{ fontSize: 12, lineHeight: 17, color: ERROR_RED, marginTop: 6 }}>{st.message}</Txt>}
                {warns.map((w, i) => (
                  <Txt key={i} style={{ fontSize: 12, lineHeight: 17, color: ink(0.7), marginTop: 6 }}>{w}</Txt>
                ))}
                {needsVerify && !isError && (
                  <Pressable
                    onPress={() => setVerified((s) => new Set(s).add(sig(item.key)))}
                    accessibilityRole="button"
                    style={{ alignSelf: 'flex-start', marginTop: 8, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: 'rgba(212,166,97,0.18)', borderWidth: 1, borderColor: C.goldDark }}
                  >
                    <Txt style={{ fontSize: 12, fontWeight: '700', color: C.goldDark }}>I have checked — this is correct</Txt>
                  </Pressable>
                )}
                {isVerified && <Txt style={{ fontSize: 11, color: C.emerald, marginTop: 6 }}>Verified by you</Txt>}
              </View>
            );
          })}
        </View>

        <View style={{ gap: 10, marginTop: 22 }}>
          <Button fullWidth disabled={!canSave} onPress={confirmAndSave}>Confirm & Save Measurements</Button>
          {!canSave && (
            <Txt style={{ fontSize: 12, color: ink(0.55), textAlign: 'center', lineHeight: 18 }}>
              {result.missing.length + result.errors.length > 0
                ? `${result.missing.length + result.errors.length} measurement${result.missing.length + result.errors.length === 1 ? '' : 's'} need${result.missing.length + result.errors.length === 1 ? 's' : ''} to be entered or corrected. `
                : ''}
              {unverified.length > 0 ? `${unverified.length} flagged measurement${unverified.length === 1 ? '' : 's'} need${unverified.length === 1 ? 's' : ''} your verification.` : ''}
            </Txt>
          )}
        </View>
      </Page>
    );
  }

  // ---------------------------------------------------------------- saved
  if (isDone) {
    return (
      <Page title={t('selfMeasurementTitle')} contentStyle={{ paddingHorizontal: 20, paddingTop: 60, alignItems: 'center' }}>
        <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(212,166,97,0.15)', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
          <Check size={28} color={C.goldDark} />
        </View>
        <Txt display style={{ fontSize: 20, fontWeight: '600' }}>Measurements Saved</Txt>
        <Txt style={{ fontSize: 14, color: ink(0.5), marginTop: 8, textAlign: 'center', maxWidth: 290, lineHeight: 20 }}>
          {profileName ? `${profileName}'s` : 'Your'} {garment ? garmentInfo[garment].title.toLowerCase() : ''} measurements have been saved to your profile.
        </Txt>
        {!!user.customerId && <Txt style={{ fontSize: 12, color: ink(0.45), marginTop: 6 }}>Customer ID: {user.customerId}</Txt>}
        <View style={{ width: '100%', gap: 12, marginTop: 40 }}>
          {forOrder ? (
            <Button fullWidth onPress={continueOrder}>Continue with my order</Button>
          ) : (
            <Button fullWidth onPress={backToProfile}>Back to my profile</Button>
          )}
          <Button variant="outline" fullWidth onPress={startAnother}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Plus size={15} color={C.royal} />
              <Txt style={{ color: C.royal, fontSize: 14, fontWeight: '500' }}>Add another measurement</Txt>
            </View>
          </Button>
        </View>
      </Page>
    );
  }

  // ---------------------------------------------------------------- category picker
  if (!garment) {
    return (
      <Page title={t('selfMeasurementTitle')} contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32 }}>
        <GarmentTypeSelect onSelect={setGarment} fieldsByGarment={fieldsByGarment} />
      </Page>
    );
  }

  // ---------------------------------------------------------------- one measurement at a time
  const rule = ruleFor(rules, garment, field.key);
  const instruction = pointInstructions[garment]?.[field.point] ?? field.hint;
  return (
    <Page title={`${garmentInfo[garment].title} · ${t('selfMeasurementTitle')}`} contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 20 }}>
        <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(212,166,97,0.12)', alignItems: 'center', justifyContent: 'center' }}>
          <Txt style={{ fontSize: 11, fontWeight: '700', color: C.goldDark }}>{step + 1}</Txt>
        </View>
        <View style={{ flexDirection: 'row', gap: 6, flex: 1 }}>
          {fields.map((fd, i) => {
            const lvl = result?.statuses[fd.key]?.level;
            const bad = lvl === 'error';
            return <View key={fd.key} style={{ height: 6, flex: 1, borderRadius: 3, backgroundColor: bad ? ERROR_RED : i <= step ? C.gold : roy(0.1) }} />;
          })}
        </View>
        <Txt style={{ fontSize: 11, color: ink(0.4), fontWeight: '500' }}>{fields.length}</Txt>
      </View>

      <View style={{ marginBottom: 20 }}>
        <MeasurementGuideDiagram garment={garment} fields={fields} activeKey={field.key} />
      </View>

      <Txt style={{ fontSize: 11, letterSpacing: 2.4, textTransform: 'uppercase', color: C.goldDark, fontWeight: '600' }}>
        {t('selfMeasurementStep')} {step + 1} {t('selfMeasurementOf')} {fields.length}
      </Txt>
      <Txt display style={{ fontSize: 22, fontWeight: '600', marginTop: 6 }}>{field.shortLabel}</Txt>
      <Txt style={{ fontSize: 14, color: ink(0.55), marginTop: 6, lineHeight: 20 }}>{instruction}</Txt>

      <View style={[{ marginTop: 16, borderRadius: 22, backgroundColor: '#fff', padding: 8 }, shadow(10, C.royalDark, 0.28)]}>
        <GarmentPointIllustration garment={garment} field={field} fields={fields} height={220} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 18, marginTop: 12 }}>
        <Pressable onPress={() => setShowGuideImage(true)} hitSlop={8}><Txt style={{ fontSize: 12, fontWeight: '700', color: C.goldDark }}>View full {garmentInfo[garment].title.toLowerCase()} guide</Txt></Pressable>
        <Pressable onPress={() => setShowSizeChart(true)} hitSlop={8}><Txt style={{ fontSize: 12, fontWeight: '700', color: C.goldDark }}>Size chart</Txt></Pressable>
      </View>

      <View style={{ marginTop: 22 }}>
        <View style={{ marginBottom: 18 }}><UnitToggle unit={unit} onChange={setUnit} /></View>
        <ValidatedMeasurementInput
          key={field.key}
          value={values[field.key]}
          onChange={(inches) => setValues((v) => ({ ...v, [field.key]: inches }))}
          unit={unit}
          rule={rule}
          label={field.shortLabel}
          warnings={result?.warnings[field.key] ?? []}
        />
      </View>

      <View style={{ flexDirection: 'row', gap: 12, marginTop: 28 }}>
        <View style={{ flex: 1 }}><Button variant="outline" fullWidth onPress={back}>{t('selfMeasurementBack')}</Button></View>
        <View style={{ flex: 1 }}>
          <Button fullWidth disabled={!stepOk} onPress={next}>{editFromReview ? 'Back to review' : isLast ? t('selfMeasurementSave') : t('selfMeasurementNext')}</Button>
        </View>
      </View>
      {stepStatus?.level === 'warning' && (
        <Txt style={{ fontSize: 11.5, color: ink(0.55), textAlign: 'center', marginTop: 10 }}>You can continue — you will be asked to verify flagged measurements on the review screen.</Txt>
      )}

      <View style={[{ marginTop: 24, borderRadius: 16, overflow: 'hidden' }, shadow(14, C.royalDark, 0.4)]}>
        <LinearGradient colors={[C.royal, C.royalDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(212,166,97,0.2)', alignItems: 'center', justifyContent: 'center' }}>
            <Video size={20} color={C.goldLight} />
          </View>
          <View style={{ flex: 1 }}>
            <Txt style={{ color: '#fff', fontSize: 14, fontWeight: '600' }}>Need assistance?</Txt>
            <Txt style={{ color: 'rgba(255,255,255,0.6)', fontSize: 12, marginTop: 2 }}>Book your video call assistant in Virtual Check option</Txt>
          </View>
        </LinearGradient>
      </View>

      {showSizeChart && <SizeChartModal onClose={() => setShowSizeChart(false)} />}
      {showGuideImage && <GuideImageModal garment={garment} onClose={() => setShowGuideImage(false)} />}
    </Page>
  );
}