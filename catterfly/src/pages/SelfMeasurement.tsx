// LOCATION: src/pages/SelfMeasurement.tsx   (REPLACE the existing file)
import React, { useState } from 'react';
import { Check, Plus, Video } from 'lucide-react-native';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Page } from '../components/layout';
import { MeasurementStepper } from '../components/MeasurementStepper';
import { GarmentTypeSelect, GarmentPointIllustration, MeasurementGuideDiagram, GuideImageModal, SizeChartModal } from '../components/measurement';
import { fieldsByGarment, garmentInfo } from '../data/measurementFields';
import { useMeasurement } from '../contexts/MeasurementContext';
import { useLanguage } from '../contexts/LanguageContext';
import type { GarmentType } from '../types';
import { useLocation, useNavigate } from '../nav/router';
import { C, ink, roy, shadow } from '../theme';
import { Button, Txt } from '../ui';

export default function SelfMeasurement() {
  const navigate = useNavigate();
  const location = useLocation();
  const { saveSelfMeasurement } = useMeasurement();
  const { t } = useLanguage();
  const profileName: string | undefined = (location.state as { profileName?: string } | undefined)?.profileName;
  const [garment, setGarment] = useState<GarmentType | null>(null);
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<Record<string, number | undefined>>({});
  const [isDone, setIsDone] = useState(false);
  const [showSizeChart, setShowSizeChart] = useState(false);
  const [showGuideImage, setShowGuideImage] = useState(false);
  const fields = garment ? fieldsByGarment[garment] : [];
  const field = fields[step];
  const isLast = step === fields.length - 1;

  const next = () => {
    if (isLast) {
      saveSelfMeasurement(values as Record<string, number>, profileName, garment ?? undefined);
      setIsDone(true);
    } else {
      setStep((s) => s + 1);
    }
  };
  const back = () => {
    if (step === 0) {
      setGarment(null);
      setValues({});
    } else {
      setStep((s) => s - 1);
    }
  };
  const startAnother = () => {
    setValues({});
    setStep(0);
    setGarment(null);
    setIsDone(false);
    navigate('/saved-measurements', { replace: true });
  };
  const backToProfile = () => navigate('/profile', { replace: true });

  if (isDone) {
    return (
      <Page title={t('selfMeasurementTitle')} contentStyle={{ paddingHorizontal: 20, paddingTop: 60, alignItems: 'center' }}>
        <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(212,166,97,0.15)', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
          <Check size={28} color={C.goldDark} />
        </View>
        <Txt display style={{ fontSize: 20, fontWeight: '600' }}>Measurements Saved</Txt>
        <Txt style={{ fontSize: 14, color: ink(0.5), marginTop: 8, textAlign: 'center', maxWidth: 280, lineHeight: 20 }}>
          {profileName ? `${profileName}'s` : 'Your'} {garment ? garmentInfo[garment].title.toLowerCase() : ''} measurements have been saved to your profile.
        </Txt>
        <View style={{ width: '100%', gap: 12, marginTop: 40 }}>
          <Button fullWidth onPress={backToProfile}>Back to profile</Button>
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

  if (!garment) {
    return (
      <Page title={t('selfMeasurementTitle')} contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32 }}>
        <GarmentTypeSelect onSelect={setGarment} fieldsByGarment={fieldsByGarment} />
      </Page>
    );
  }

  return (
    <Page title={`${garmentInfo[garment].title} · ${t('selfMeasurementTitle')}`} contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 20 }}>
        <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(212,166,97,0.12)', alignItems: 'center', justifyContent: 'center' }}>
          <Txt style={{ fontSize: 11, fontWeight: '700', color: C.goldDark }}>{step + 1}</Txt>
        </View>
        <View style={{ flexDirection: 'row', gap: 6, flex: 1 }}>
          {fields.map((_, i) => (
            <View key={i} style={{ height: 6, flex: 1, borderRadius: 3, backgroundColor: i <= step ? C.gold : roy(0.1) }} />
          ))}
        </View>
        <Txt style={{ fontSize: 11, color: ink(0.4), fontWeight: '500' }}>{fields.length}</Txt>
      </View>

      <View style={{ marginBottom: 20 }}>
        <MeasurementGuideDiagram garment={garment} fields={fields} activeKey={field.key} />
      </View>

      <Txt style={{ fontSize: 11, letterSpacing: 2.4, textTransform: 'uppercase', color: C.goldDark, fontWeight: '600' }}>
        {t('selfMeasurementStep')} {step + 1} {t('selfMeasurementOf')} {fields.length}
      </Txt>
      <Txt display style={{ fontSize: 22, fontWeight: '600', marginTop: 6 }}>{field.label}</Txt>
      <Txt style={{ fontSize: 14, color: ink(0.5), marginTop: 6, lineHeight: 20 }}>{field.hint}</Txt>

      <View style={[{ marginTop: 16, borderRadius: 22, backgroundColor: '#fff', padding: 8 }, shadow(10, C.royalDark, 0.28)]}>
        <GarmentPointIllustration garment={garment} field={field} fields={fields} height={220} />
      </View>

      {/* Type the whole number (e.g. 35), then nudge with − / + in 0.1 steps (35.1, 35.2 …) */}
      <View style={{ marginTop: 24 }}>
        <MeasurementStepper key={field.key} value={values[field.key]} onChange={(n) => setValues((v) => ({ ...v, [field.key]: n }))} />
        <Txt style={{ fontSize: 11, color: ink(0.4), textAlign: 'center', marginTop: 10 }}>Type the number, then use + / − to adjust by 0.1</Txt>
      </View>

      <View style={{ flexDirection: 'row', gap: 12, marginTop: 32 }}>
        <View style={{ flex: 1 }}><Button variant="outline" fullWidth onPress={back}>{t('selfMeasurementBack')}</Button></View>
        <View style={{ flex: 1 }}><Button fullWidth disabled={!(values[field.key] && values[field.key]! > 0)} onPress={next}>{isLast ? t('selfMeasurementSave') : t('selfMeasurementNext')}</Button></View>
      </View>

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