// LOCATION: src/components/AddressForm.tsx   (REPLACE the existing file)
//
// Structured address form with a "Check Serviceability" button wired to ServiceabilityContext
// (which is fed by the Admin Serviceability module).
//
// Usage:
//   const form = useAddressForm();
//   <AddressForm form={form} />
//   <Button disabled={!form.canSubmit} onPress={() => save(form.fields, form.fullAddress)} />
import React, { useCallback, useRef, useState } from 'react';
import { CheckCircle2, Info, MapPin, XCircle } from 'lucide-react-native';
import { View } from 'react-native';
import { useServiceability, type AddressCheckResult } from '../contexts/ServiceabilityContext';
import { useLanguage } from '../contexts/LanguageContext';
import { C, ink } from '../theme';
import { Button, Field, Txt } from '../ui';

export interface AddressFields {
  doorNo: string;
  building: string;
  street: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
  landmark: string;
  instructions: string; // optional
}

export const emptyAddress: AddressFields = {
  doorNo: '', building: '', street: '', area: '', city: '', state: '', pincode: '', landmark: '', instructions: '',
};

type Required = Exclude<keyof AddressFields, 'instructions'>;
const REQUIRED: Required[] = ['doorNo', 'building', 'street', 'area', 'city', 'state', 'pincode', 'landmark'];

function fieldError(key: Required, v: string): boolean {
  const s = v.trim();
  if (key === 'pincode') return !/^\d{6}$/.test(s);
  return s.length < (key === 'doorNo' ? 1 : 2);
}

/** One readable line: "12, Rose Apartments, Anna Salai, Anna Nagar, Madurai, Tamil Nadu - 625020 (Landmark: Near Meenakshi Temple)" */
export function formatAddress(a: AddressFields): string {
  const main = [a.doorNo, a.building, a.street, a.area, a.city, a.state].map((s) => s.trim()).filter(Boolean).join(', ');
  return `${main} - ${a.pincode.trim()} (Landmark: ${a.landmark.trim()})`;
}

type Status = 'idle' | 'checking' | 'serviceable' | 'unserviceable';

/**
 * options.hideCheck = true  (used by Book Measurement)
 *   No "Check Availability" button here: the location was already checked before the customer reached the screen,
 *   and the caller validates the PIN itself. The form is simply complete / not complete.
 *
 * options.allowUnverified = true
 *   The customer is never blocked by the serviceability check. An address outside the known areas just shows a polite
 *   "our team will confirm" note, and the request goes to the admin panel where the address is approved or declined.
 */
export function useAddressForm(initial: Partial<AddressFields> = {}, options: { allowUnverified?: boolean; hideCheck?: boolean } = {}) {
  const allowUnverified = !!options.allowUnverified;
  const hideCheck = !!options.hideCheck;
  const { checkAddress } = useServiceability();
  const [fields, setFields] = useState<AddressFields>({ ...emptyAddress, ...initial });
  const [touched, setTouched] = useState(false);
  const [status, setStatus] = useState<Status>('idle');
  const [result, setResult] = useState<AddressCheckResult | null>(null);
  const token = useRef(0);

  const setField = useCallback((key: keyof AddressFields, value: string) => {
    setFields((f) => ({ ...f, [key]: key === 'pincode' ? value.replace(/\D/g, '').slice(0, 6) : value }));
    // the check only applies to the PIN / city / state it was run for — editing them invalidates it
    if (key === 'pincode' || key === 'state' || key === 'city') {
      token.current++;
      setStatus('idle');
      setResult(null);
    }
  }, []);

  const complete = REQUIRED.every((k) => !fieldError(k, fields[k]));

  const check = useCallback(async () => {
    setTouched(true);
    if (fieldError('pincode', fields.pincode)) return;
    const mine = ++token.current;
    setStatus('checking');
    const res = await checkAddress({ pincode: fields.pincode, state: fields.state, city: fields.city });
    if (mine !== token.current) return; // edited while checking
    setResult(res);
    setStatus(res.serviceable ? 'serviceable' : 'unserviceable');
  }, [checkAddress, fields.pincode, fields.state, fields.city]);

  return {
    fields,
    setField,
    touched,
    markTouched: () => setTouched(true),
    status,
    result,
    check,
    complete,
    /** true only when every mandatory field is valid AND the address passed the serviceability check */
    canSubmit: hideCheck ? complete : allowUnverified ? complete && status !== 'checking' : complete && status === 'serviceable',
    allowUnverified,
    hideCheck,
    fullAddress: formatAddress(fields),
    reset: () => {
      token.current++;
      setFields({ ...emptyAddress });
      setTouched(false);
      setStatus('idle');
      setResult(null);
    },
  };
}
export type AddressFormState = ReturnType<typeof useAddressForm>;

const TEXT = {
  en: {
    doorNo: 'House / Door No.', doorNoPh: 'e.g. 12 or 4/B',
    building: 'Building / Apartment Name', buildingPh: 'e.g. Rose Apartments',
    street: 'Street Name', streetPh: 'e.g. Anna Salai',
    area: 'Area', areaPh: 'e.g. Anna Nagar',
    city: 'City', cityPh: 'e.g. Madurai',
    state: 'State', statePh: 'e.g. Tamil Nadu',
    pincode: 'PIN Code', pincodePh: '6-digit PIN code',
    landmark: 'Nearest Landmark', landmarkPh: 'e.g. Near Meenakshi Temple',
    instructions: 'Address Instructions (optional)', instructionsPh: 'e.g. Ring the bell twice, 2nd floor',
    required: 'This field is required', pinInvalid: 'Enter a valid 6-digit PIN code',
    check: 'Check Availability', checking: 'Checking…', recheck: 'Check again',
    ok: (c: string, s: string) => `Great news! We serve ${c}, ${s}. A representative can visit this address.`,
    notServed: 'Sorry, this address is outside our current service area.',
    stateMismatch: (s: string) => `This PIN code belongs to ${s}. Please correct the state.`,
    badPin: 'Please enter a valid 6-digit PIN code.',
    mustCheck: 'Please check serviceability to continue.',
    review: 'Thank you for sharing your address. Our team will confirm availability for this location and update you shortly. You can go ahead with your appointment request.',
    optionalCheck: 'You can check availability now, or continue. Our team confirms every address before the visit.',
  },
  ta: {
    doorNo: 'வீடு / கதவு எண்', doorNoPh: 'எ.கா. 12 அல்லது 4/B',
    building: 'கட்டிடம் / அபார்ட்மெண்ட் பெயர்', buildingPh: 'எ.கா. ரோஸ் அபார்ட்மெண்ட்ஸ்',
    street: 'தெரு பெயர்', streetPh: 'எ.கா. அண்ணா சாலை',
    area: 'பகுதி', areaPh: 'எ.கா. அண்ணா நகர்',
    city: 'நகரம்', cityPh: 'எ.கா. மதுரை',
    state: 'மாநிலம்', statePh: 'எ.கா. தமிழ்நாடு',
    pincode: 'பின்கோடு', pincodePh: '6 இலக்க பின்கோடு',
    landmark: 'அருகிலுள்ள அடையாளம்', landmarkPh: 'எ.கா. மீனாட்சி கோவில் அருகில்',
    instructions: 'முகவரி குறிப்புகள் (விருப்பம்)', instructionsPh: 'எ.கா. இரண்டு முறை மணி அடிக்கவும், 2வது தளம்',
    required: 'இந்தப் புலம் அவசியம்', pinInvalid: 'சரியான 6 இலக்க பின்கோடை உள்ளிடவும்',
    check: 'சேவை கிடைக்குமா என சரிபார்க்கவும்', checking: 'சரிபார்க்கிறது…', recheck: 'மீண்டும் சரிபார்க்கவும்',
    ok: (c: string, s: string) => `நல்ல செய்தி! நாங்கள் ${c}, ${s} பகுதியில் சேவை வழங்குகிறோம். எங்கள் பிரதிநிதி இந்த முகவரிக்கு வருவார்.`,
    notServed: 'மன்னிக்கவும், இந்த முகவரி எங்கள் தற்போதைய சேவைப் பகுதிக்கு வெளியே உள்ளது.',
    stateMismatch: (s: string) => `இந்த பின்கோடு ${s} மாநிலத்தைச் சேர்ந்தது. மாநிலத்தைச் சரிசெய்யவும்.`,
    badPin: 'சரியான 6 இலக்க பின்கோடை உள்ளிடவும்.',
    mustCheck: 'தொடர சேவை கிடைக்குமா என சரிபார்க்கவும்.',
    review: 'உங்கள் முகவரியைப் பகிர்ந்ததற்கு நன்றி. இந்த இடத்தில் சேவை கிடைக்குமா என்பதை எங்கள் குழு உறுதிசெய்து விரைவில் உங்களுக்குத் தெரிவிக்கும். நீங்கள் உங்கள் சந்திப்பு கோரிக்கையைத் தொடரலாம்.',
    optionalCheck: 'இப்போது சேவை கிடைக்குமா என சரிபார்க்கலாம் அல்லது தொடரலாம். வருகைக்கு முன் ஒவ்வொரு முகவரியையும் எங்கள் குழு உறுதிசெய்யும்.',
  },
} as const;

export function useAddressText() {
  const { language } = useLanguage();
  return TEXT[language] ?? TEXT.en;
}

function Labeled({ label, required, error, children }: { label: string; required?: boolean; error?: string | false; children: React.ReactNode }) {
  return (
    <View>
      <Txt style={{ fontSize: 11, fontWeight: '500', color: ink(0.6), marginBottom: 6 }}>
        {label}
        {required ? <Txt style={{ fontSize: 11, color: '#ef4444' }}> *</Txt> : null}
      </Txt>
      {children}
      {error ? <Txt style={{ fontSize: 11, color: '#ef4444', marginTop: 4, marginLeft: 2 }}>{error}</Txt> : null}
    </View>
  );
}

export function AddressForm({ form }: { form: AddressFormState }) {
  const s = useAddressText();
  const { language } = useLanguage();
  const { fields, setField, touched, markTouched, status, result, check, complete, allowUnverified, hideCheck } = form;
  const err = (k: Required) => touched && fieldError(k, fields[k]);
  const msg = (k: Required) => (err(k) ? (k === 'pincode' ? s.pinInvalid : s.required) : false);
  const common = { onBlur: markTouched, autoCorrect: false } as const;

  return (
    <View style={{ gap: 14 }}>
      <Labeled label={s.doorNo} required error={msg('doorNo')}>
        <Field value={fields.doorNo} onChangeText={(v) => setField('doorNo', v)} placeholder={s.doorNoPh} invalid={err('doorNo')} {...common} />
      </Labeled>
      <Labeled label={s.building} required error={msg('building')}>
        <Field value={fields.building} onChangeText={(v) => setField('building', v)} placeholder={s.buildingPh} invalid={err('building')} {...common} />
      </Labeled>
      <Labeled label={s.street} required error={msg('street')}>
        <Field value={fields.street} onChangeText={(v) => setField('street', v)} placeholder={s.streetPh} invalid={err('street')} {...common} />
      </Labeled>
      <Labeled label={s.area} required error={msg('area')}>
        <Field value={fields.area} onChangeText={(v) => setField('area', v)} placeholder={s.areaPh} invalid={err('area')} {...common} />
      </Labeled>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Labeled label={s.city} required error={msg('city')}>
            <Field value={fields.city} onChangeText={(v) => setField('city', v)} placeholder={s.cityPh} invalid={err('city')} {...common} />
          </Labeled>
        </View>
        <View style={{ flex: 1 }}>
          <Labeled label={s.state} required error={msg('state')}>
            <Field value={fields.state} onChangeText={(v) => setField('state', v)} placeholder={s.statePh} invalid={err('state')} {...common} />
          </Labeled>
        </View>
      </View>
      <Labeled label={s.pincode} required error={msg('pincode')}>
        <Field value={fields.pincode} onChangeText={(v) => setField('pincode', v)} placeholder={s.pincodePh} keyboardType="number-pad" maxLength={6} invalid={err('pincode')} {...common} />
      </Labeled>
      <Labeled label={s.landmark} required error={msg('landmark')}>
        <Field value={fields.landmark} onChangeText={(v) => setField('landmark', v)} placeholder={s.landmarkPh} invalid={err('landmark')} {...common} />
      </Labeled>
      <Labeled label={s.instructions}>
        <Field
          value={fields.instructions}
          onChangeText={(v) => setField('instructions', v.slice(0, 200))}
          placeholder={s.instructionsPh}
          multiline
          numberOfLines={2}
          style={{ minHeight: 64, textAlignVertical: 'top' }}
        />
      </Labeled>

      {/* ---- Check Serviceability ---- */}
      {!hideCheck && (
        <View style={{ gap: 10 }}>
          <Button variant="outline" fullWidth disabled={status === 'checking' || fields.pincode.length !== 6} onPress={check}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <MapPin size={15} color={C.royal} />
              <Txt style={{ color: C.royal, fontSize: 14, fontWeight: '500' }}>
                {status === 'checking' ? s.checking : status === 'idle' ? s.check : s.recheck}
              </Txt>
            </View>
          </Button>

          {status === 'serviceable' && result?.area && (
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
              <CheckCircle2 size={16} color={C.emerald} style={{ marginTop: 1 }} />
              <Txt style={{ fontSize: 13, color: C.emerald, flex: 1 }}>{s.ok(language === 'ta' && result.area.cityTa ? result.area.cityTa : result.area.city, result.area.state)}</Txt>
            </View>
          )}
          {status === 'unserviceable' && (allowUnverified && result?.reason !== 'invalid_pin' ? (
            // polite, non-blocking note: the admin panel approves the address after the request is sent
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
              <Info size={16} color={C.goldDark} style={{ marginTop: 1 }} />
              <Txt style={{ fontSize: 13, color: ink(0.7), flex: 1, lineHeight: 19 }}>{s.review}</Txt>
            </View>
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
              <XCircle size={16} color={C.blush} style={{ marginTop: 1 }} />
              <Txt style={{ fontSize: 13, color: C.blush, flex: 1 }}>
                {result?.reason === 'state_mismatch' && result.area
                  ? s.stateMismatch(result.area.state)
                  : result?.reason === 'invalid_pin'
                    ? s.badPin
                    : s.notServed}
              </Txt>
            </View>
          ))}
          {status === 'idle' && complete && (
            <Txt style={{ fontSize: 12, color: ink(0.5) }}>{allowUnverified ? s.optionalCheck : s.mustCheck}</Txt>
          )}
        </View>
      )}
    </View>
  );
}