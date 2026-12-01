// LOCATION: src/pages/UploadMeasurement.tsx   (REPLACE the existing file)
// CHANGE: when opened from an order (Measurement Choice), the saved screen has "Continue with my order"
//         -> confirms the measurement just saved and goes to Order Review -> Checkout.
// Route: '/upload-measurement'  — for customers who already know their measurements.
// One sheet with a small input per measurement (Bust, Waist …), a name, and Save.
import React, { useState } from 'react';
import { Check } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { Page } from '../components/layout';
import { MeasurementStepper } from '../components/MeasurementStepper';
import { fieldsByGarment, GARMENT_ORDER, garmentInfo } from '../data/measurementFields';
import { useMeasurement } from '../contexts/MeasurementContext';
import { useCart } from '../contexts/CartContext';
import { useLanguage } from '../contexts/LanguageContext';
import type { GarmentType } from '../types';
import { useLocation, useNavigate } from '../nav/router';
import { C, gld, ink, roy } from '../theme';
import { Button, Card, Field, Txt } from '../ui';

const TEXT = {
  en: {
    title: 'Upload Measurements',
    intro: 'Already know your measurements? Type them in below and save them to your profile.',
    garment: 'Garment', name: 'Save as', namePh: 'e.g. My Measurements, Bhavitra',
    sheet: 'Measurement sheet', tip: 'Type the whole number (e.g. 35), then use + / − to adjust by 0.1.',
    filled: 'filled', save: 'Save Measurements', fillAll: 'Fill in every measurement to save',
    savedTitle: 'Measurements Saved', savedDesc: 'has been saved to your measurements.',
    view: 'View my measurements', another: 'Add another',
    defaultName: 'My Measurements',
  },
  ta: {
    title: 'அளவுகளை பதிவேற்றவும்',
    intro: 'உங்கள் அளவுகள் தெரியுமா? கீழே பதிவிட்டு உங்கள் சுயவிவரத்தில் சேமிக்கவும்.',
    garment: 'ஆடை', name: 'இந்தப் பெயரில் சேமிக்க', namePh: 'எ.கா. எனது அளவுகள், பவித்ரா',
    sheet: 'அளவு படிவம்', tip: 'முழு எண்ணை உள்ளிடவும் (எ.கா. 35), பின் + / − மூலம் 0.1 ஆக மாற்றவும்.',
    filled: 'நிரப்பப்பட்டது', save: 'அளவுகளை சேமிக்கவும்', fillAll: 'சேமிக்க அனைத்து அளவுகளையும் நிரப்பவும்',
    savedTitle: 'அளவுகள் சேமிக்கப்பட்டன', savedDesc: 'உங்கள் அளவுகளில் சேமிக்கப்பட்டது.',
    view: 'எனது அளவுகளைப் பார்க்க', another: 'மேலும் சேர்க்க',
    defaultName: 'எனது அளவுகள்',
  },
} as const;

const GARMENTS: GarmentType[] = GARMENT_ORDER;

export default function UploadMeasurement() {
  const navigate = useNavigate();
  const location = useLocation();
  const { saveSelfMeasurement, getMeasurementsByGarment, confirmMeasurement } = useMeasurement();
  const { selectedDesign, setMeasurementOption } = useCart();
  const { language } = useLanguage();
  // true when the customer came here from an order (Measurement Choice), not from their profile
  const forOrder = !!(location.state as { forOrder?: boolean } | undefined)?.forOrder && !!selectedDesign;
  const s = TEXT[language as 'en' | 'ta'] ?? TEXT.en;

  const [garment, setGarment] = useState<GarmentType>(GARMENT_ORDER[0]);
  const [name, setName] = useState<string>(s.defaultName);
  const [values, setValues] = useState<Record<string, number | undefined>>({});
  const [savedName, setSavedName] = useState<string | null>(null);

  const fields = fieldsByGarment[garment];
  const filled = fields.filter((f) => (values[f.key] ?? 0) > 0).length;
  const complete = filled === fields.length && name.trim().length > 0;

  const pickGarment = (g: GarmentType) => { setGarment(g); setValues({}); };

  const save = () => {
    if (!complete) return;
    const clean: Record<string, number> = {};
    fields.forEach((f) => { clean[f.key] = values[f.key] as number; });
    saveSelfMeasurement(clean, name.trim(), garment);
    setSavedName(name.trim());
  };

  // Use the measurement that was just saved for this order, then carry on to Order Review -> Checkout.
  const continueOrder = () => {
    const latest = getMeasurementsByGarment(garment)[0];
    if (latest) confirmMeasurement(latest.id);
    setMeasurementOption('self');
    navigate('/order-review', { replace: true });
  };

  if (savedName) {
    return (
      <Page title={s.title} contentStyle={{ paddingHorizontal: 20, paddingTop: 60, alignItems: 'center' }}>
        <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: gld(0.15), alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
          <Check size={28} color={C.goldDark} />
        </View>
        <Txt display style={{ fontSize: 20, fontWeight: '600' }}>{s.savedTitle}</Txt>
        <Txt style={{ fontSize: 14, color: ink(0.5), marginTop: 8, textAlign: 'center', maxWidth: 280, lineHeight: 20 }}>“{savedName}” {s.savedDesc}</Txt>
        <View style={{ width: '100%', gap: 12, marginTop: 40 }}>
          {forOrder ? (
            <Button fullWidth onPress={continueOrder}>{language === 'ta' ? 'என் ஆர்டரைத் தொடரவும்' : 'Continue with my order'}</Button>
          ) : (
            <Button fullWidth onPress={() => navigate('/measurements', { replace: true })}>{s.view}</Button>
          )}
          <Button variant="outline" fullWidth onPress={() => { setSavedName(null); setValues({}); setName(s.defaultName); }}>{s.another}</Button>
        </View>
      </Page>
    );
  }

  return (
    <Page
      title={s.title}
      contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24 }}
      bottom={
        <View>
          {!complete && <Txt style={{ fontSize: 11, color: ink(0.5), textAlign: 'center', marginBottom: 8 }}>{s.fillAll}</Txt>}
          <Button fullWidth disabled={!complete} onPress={save}>{s.save}</Button>
        </View>
      }
    >
      <Txt style={{ fontSize: 13, color: ink(0.55), lineHeight: 19 }}>{s.intro}</Txt>

      <Txt style={labelStyle}>{s.garment}</Txt>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {GARMENTS.map((g) => {
          const on = g === garment;
          return (
            <Pressable key={g} onPress={() => pickGarment(g)} style={{ flex: 1, alignItems: 'center', borderRadius: 999, borderWidth: 1, paddingVertical: 10, backgroundColor: on ? C.royal : '#fff', borderColor: on ? C.royal : roy(0.15) }}>
              <Txt style={{ fontSize: 12, fontWeight: '600', color: on ? C.goldLight : ink(0.7) }}>{garmentInfo[g].title}</Txt>
            </Pressable>
          );
        })}
      </View>

      <Txt style={labelStyle}>{s.name}</Txt>
      <Field value={name} onChangeText={setName} placeholder={s.namePh} maxLength={40} />

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 24, marginBottom: 6 }}>
        <Txt style={{ ...labelStyle, marginTop: 0, marginBottom: 0 }}>{s.sheet}</Txt>
        <Txt style={{ fontSize: 11, color: C.goldDark, fontWeight: '600' }}>{filled}/{fields.length} {s.filled}</Txt>
      </View>
      <Txt style={{ fontSize: 11, color: ink(0.45), marginBottom: 10 }}>{s.tip}</Txt>

      <Card style={{ paddingVertical: 4, paddingHorizontal: 14 }}>
        {fields.map((f, i) => (
          <View key={f.key} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: roy(0.06) }}>
            <Txt style={{ fontSize: 13, fontWeight: '500', flex: 1, paddingRight: 8 }}>{f.shortLabel}</Txt>
            <MeasurementStepper size="sm" unit={f.unit} value={values[f.key]} onChange={(n) => setValues((v) => ({ ...v, [f.key]: n }))} />
          </View>
        ))}
      </Card>
    </Page>
  );
}

const labelStyle = { fontSize: 11, fontWeight: '500' as const, color: ink(0.6), textTransform: 'uppercase' as const, letterSpacing: 0.5, marginTop: 20, marginBottom: 8 };