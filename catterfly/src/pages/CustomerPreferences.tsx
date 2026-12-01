// LOCATION: src/pages/CustomerPreferences.tsx   (NEW file — register the route '/customer-preferences' in your routes list)
// CHANGE: measurement source wording comes from lib/measurementSource (adds 'Video-call assisted').
import React, { useMemo, useState } from 'react';
import { CalendarHeart, Check, ChevronRight, Pencil, Plus, Ruler, ShieldCheck, Sparkles, Trash2, X } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { Page } from '../components/layout';
import { CalendarPicker, DateField } from '../components/CalendarPicker';
import { useUser } from '../contexts/UserContext';
import { useMeasurement } from '../contexts/MeasurementContext';
import { GARMENT_ORDER, garmentInfo } from '../data/measurementFields';
import type { Gender, SpecialDate } from '../types';
import { useNavigate } from '../nav/router';
import { C, gld, ink, roy } from '../theme';
import { Badge, Button, Card, Field, Sheet, Txt } from '../ui';
import { sourceLabel } from '../lib/measurementSource';

const GENDERS: Gender[] = ['Female', 'Male', 'Other', 'Prefer not to say'];
const DATE_LABELS = ['Anniversary', 'Birthday', 'Other'] as const;

/* ---------------------------- helpers ---------------------------- */

/** Valid real calendar date, not in the future. `yearOptional` allows DD/MM (e.g. a family birthday). */
function validateDate(v: string, yearOptional = false): string | null {
  if (!v) return null;
  const parts = v.split('/');
  const full = parts.length === 3 && parts[2].length === 4;
  const short = parts.length === 2 && yearOptional && parts[1].length === 2;
  if (!full && !short) return yearOptional ? 'Use DD/MM or DD/MM/YYYY' : 'Use DD/MM/YYYY';
  const day = Number(parts[0]);
  const month = Number(parts[1]);
  const year = full ? Number(parts[2]) : 2000; // leap year so 29/02 is accepted without a year
  const dt = new Date(year, month - 1, day);
  if (dt.getFullYear() !== year || dt.getMonth() !== month - 1 || dt.getDate() !== day) return 'Enter a real date';
  if (full && (year < 1900 || dt.getTime() > Date.now())) return 'Enter a real date';
  return null;
}

const validEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

function cmToFtIn(cm: number) {
  const totalIn = cm / 2.54;
  const ft = Math.floor(totalIn / 12);
  const inch = Math.round(totalIn - ft * 12);
  return inch === 12 ? `${ft + 1} ft 0 in` : `${ft} ft ${inch} in`;
}

const num = (v: string) => (v.trim() === '' ? undefined : Number(v));

/* --------------------------- small pieces -------------------------- */

function SectionTitle({ children }: { children: string }) {
  return (
    <Txt style={{ fontSize: 11, fontWeight: '600', letterSpacing: 1.8, textTransform: 'uppercase', color: C.goldDark, marginBottom: 8, marginTop: 4 }}>
      {children}
    </Txt>
  );
}

function ReadRow({ label, value, last, children }: { label: string; value?: string; last?: boolean; children?: React.ReactNode }) {
  return (
    <View style={{ paddingVertical: 12, borderBottomWidth: last ? 0 : 1, borderBottomColor: roy(0.06) }}>
      <Txt style={{ fontSize: 11, color: ink(0.45), marginBottom: 3 }}>{label}</Txt>
      {children ?? <Txt style={{ fontSize: 14, fontWeight: '500', color: value ? C.royalDark : ink(0.3) }}>{value || 'Not added'}</Txt>}
    </View>
  );
}

function FieldLabel({ children }: { children: string }) {
  return <Txt style={{ fontSize: 11, letterSpacing: 1.1, textTransform: 'uppercase', color: ink(0.5), marginBottom: 6 }}>{children}</Txt>;
}

function ErrorText({ children }: { children?: string | null }) {
  return children ? <Txt style={{ fontSize: 11, color: C.red, marginTop: 4 }}>{children}</Txt> : null;
}

function CardHeader({ title, editing, onEdit }: { title: string; editing: boolean; onEdit: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <Txt display style={{ fontSize: 16, fontWeight: '600' }}>{title}</Txt>
      {!editing && (
        <Pressable onPress={onEdit} accessibilityLabel={`Edit ${title}`} hitSlop={8} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: gld(0.15), alignItems: 'center', justifyContent: 'center' }}>
          <Pencil size={14} color={C.goldDark} />
        </Pressable>
      )}
    </View>
  );
}

function SaveCancel({ onSave, onCancel, disabled }: { onSave: () => void; onCancel: () => void; disabled?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', gap: 12, marginTop: 16 }}>
      <View style={{ flex: 1 }}>
        <Button variant="outline" fullWidth onPress={onCancel}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <X size={15} color={C.royal} />
            <Txt style={{ color: C.royal, fontSize: 14, fontWeight: '500' }}>Cancel</Txt>
          </View>
        </Button>
      </View>
      <View style={{ flex: 1 }}>
        <Button fullWidth disabled={disabled} onPress={onSave}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Check size={15} color={C.royalDark} />
            <Txt style={{ fontSize: 15, fontWeight: '600' }}>Save</Txt>
          </View>
        </Button>
      </View>
    </View>
  );
}

/* ------------------------------ page ------------------------------ */

export default function CustomerPreferences() {
  const navigate = useNavigate();
  const { user, updateUser } = useUser();
  const { savedMeasurements } = useMeasurement();

  // which date is being picked in the calendar
  const [calendar, setCalendar] = useState<'dob' | 'special' | null>(null);

  /* ---- A. Personal details ---- */
  const [editPersonal, setEditPersonal] = useState(false);
  const [name, setName] = useState('');
  const [gender, setGender] = useState<Gender | undefined>(undefined);
  const [dob, setDob] = useState('');
  const [email, setEmail] = useState('');
  const [touched, setTouched] = useState(false);

  const nameErr = !name.trim() ? 'Name is required' : null;
  const dobErrNow = validateDate(dob);
  const dobErr = dobErrNow && (touched || dob.length === 10) ? dobErrNow : null;
  const emailErr = email.trim() && !validEmail(email) ? 'Enter a valid email address' : null;
  const personalValid = !nameErr && !dobErrNow && !emailErr;

  const startPersonal = () => {
    setName(user.name ?? '');
    setGender(user.gender);
    setDob(user.dateOfBirth ?? '');
    setEmail(user.email ?? '');
    setTouched(false);
    setEditPersonal(true);
  };
  const savePersonal = () => {
    setTouched(true);
    if (!personalValid) return;
    updateUser({ name: name.trim(), gender, dateOfBirth: dob || undefined, email: email.trim() });
    setEditPersonal(false);
  };

  /* ---- Special dates ---- */
  const [dateSheet, setDateSheet] = useState(false);
  const [dateLabelKind, setDateLabelKind] = useState<(typeof DATE_LABELS)[number]>('Anniversary');
  const [customLabel, setCustomLabel] = useState('');
  const [dateValue, setDateValue] = useState('');
  const [dateTouched, setDateTouched] = useState(false);
  const specialDates = user.specialDates ?? [];

  const finalLabel = dateLabelKind === 'Other' ? customLabel.trim() : dateLabelKind;
  const specialErr = !dateValue ? 'Enter the date' : validateDate(dateValue, true);
  const labelErr = !finalLabel ? 'Give this date a name' : null;

  const openDateSheet = () => {
    setDateLabelKind('Anniversary');
    setCustomLabel('');
    setDateValue('');
    setDateTouched(false);
    setDateSheet(true);
  };
  const addSpecialDate = () => {
    setDateTouched(true);
    if (specialErr || labelErr) return;
    const entry: SpecialDate = { id: `sd${Date.now()}`, label: finalLabel, date: dateValue };
    updateUser({ specialDates: [...specialDates, entry] });
    setDateSheet(false);
  };
  const removeSpecialDate = (id: string) => updateUser({ specialDates: specialDates.filter((d) => d.id !== id) });

  /* ---- B. Body details ---- */
  const [editBody, setEditBody] = useState(false);
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const [bodyTouched, setBodyTouched] = useState(false);

  const h = num(height);
  const w = num(weight);
  const heightErr = h !== undefined && (Number.isNaN(h) || h < 50 || h > 250) ? 'Enter height between 50 and 250 cm' : null;
  const weightErr = w !== undefined && (Number.isNaN(w) || w < 10 || w > 300) ? 'Enter weight between 10 and 300 kg' : null;

  const startBody = () => {
    setHeight(user.heightCm !== undefined ? String(user.heightCm) : '');
    setWeight(user.weightKg !== undefined ? String(user.weightKg) : '');
    setBodyTouched(false);
    setEditBody(true);
  };
  const saveBody = () => {
    setBodyTouched(true);
    if (heightErr || weightErr) return;
    updateUser({ heightCm: h, weightKg: w });
    setEditBody(false);
  };

  /* ---- Measurements by category ---- */
  const byGarment = useMemo(() => {
    const map = {} as Record<(typeof GARMENT_ORDER)[number], typeof savedMeasurements>;
    GARMENT_ORDER.forEach((g) => (map[g] = savedMeasurements.filter((m) => m.garment === g).sort((a, b) => (b.submittedAt ? new Date(b.submittedAt).getTime() : 0) - (a.submittedAt ? new Date(a.submittedAt).getTime() : 0))));
    return map;
  }, [savedMeasurements]);


  return (
    <Page title="Customer Preferences" contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 40 }}>
      {/* ------------------------------ A. PERSONAL DETAILS ------------------------------ */}
      <SectionTitle>Personal Details</SectionTitle>
      <Card>
        <CardHeader title="Your details" editing={editPersonal} onEdit={startPersonal} />

        {!editPersonal ? (
          <View style={{ marginTop: 6 }}>
            <ReadRow label="Customer Name" value={user.name} />
            <ReadRow label="Customer ID">
              <Txt style={{ fontSize: 14, fontWeight: '600', letterSpacing: 0.6, color: C.royalDark }} selectable>{user.customerId}</Txt>
            </ReadRow>
            <ReadRow label="Gender" value={user.gender} />
            <ReadRow label="Date of Birth" value={user.dateOfBirth} />
            <ReadRow label="Email ID" value={user.email} />
            <ReadRow label="Mobile Number" last>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Txt style={{ fontSize: 14, fontWeight: '500', color: user.phone ? C.royalDark : ink(0.3) }}>{user.phone || 'Not added'}</Txt>
                {!!user.phone && <Badge tone="gold">Verified</Badge>}
              </View>
            </ReadRow>
          </View>
        ) : (
          <View style={{ marginTop: 14 }}>
            <FieldLabel>Customer Name</FieldLabel>
            <Field value={name} onChangeText={setName} placeholder="Your name" invalid={touched && !!nameErr} autoCapitalize="words" />
            {touched && <ErrorText>{nameErr}</ErrorText>}

            <View style={{ marginTop: 16 }}>
              <FieldLabel>Customer ID</FieldLabel>
              <View style={{ borderRadius: 12, borderWidth: 1, borderColor: roy(0.08), backgroundColor: roy(0.04), paddingHorizontal: 16, paddingVertical: 12 }}>
                <Txt style={{ fontSize: 14, color: ink(0.55), letterSpacing: 0.6 }}>{user.customerId}</Txt>
              </View>
              <Txt style={{ fontSize: 11, color: ink(0.4), marginTop: 4 }}>Assigned to you by Catterfly — it cannot be changed.</Txt>
            </View>

            <View style={{ marginTop: 16 }}>
              <FieldLabel>Gender</FieldLabel>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {GENDERS.map((g) => {
                  const on = gender === g;
                  return (
                    <Pressable key={g} onPress={() => setGender(g)} style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: on ? C.gold : roy(0.12), backgroundColor: on ? gld(0.15) : '#fff' }}>
                      <Txt style={{ fontSize: 13, fontWeight: on ? '600' : '400', color: on ? C.goldDark : ink(0.65) }}>{g}</Txt>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={{ marginTop: 16 }}>
              <FieldLabel>Date of Birth</FieldLabel>
              <DateField value={dob} placeholder="Select date of birth" onPress={() => setCalendar('dob')} invalid={!!dobErr} />
              <ErrorText>{dobErr}</ErrorText>
            </View>

            <View style={{ marginTop: 16 }}>
              <FieldLabel>Email ID</FieldLabel>
              <Field value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} invalid={!!emailErr} />
              <ErrorText>{emailErr}</ErrorText>
            </View>

            <View style={{ marginTop: 16 }}>
              <FieldLabel>Mobile Number</FieldLabel>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 12, borderWidth: 1, borderColor: roy(0.08), backgroundColor: roy(0.04), paddingHorizontal: 16, paddingVertical: 12 }}>
                <Txt style={{ flex: 1, fontSize: 14, color: ink(0.55) }}>{user.phone || 'Not added'}</Txt>
                <ShieldCheck size={15} color={C.goldDark} />
              </View>
              <Txt style={{ fontSize: 11, color: ink(0.4), marginTop: 4 }}>Verified with OTP, so it can’t be edited here.</Txt>
            </View>

            <SaveCancel onSave={savePersonal} onCancel={() => setEditPersonal(false)} disabled={touched && !personalValid} />
          </View>
        )}
      </Card>

      {/* Other special dates */}
      <Card style={{ marginTop: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Txt display style={{ fontSize: 16, fontWeight: '600' }}>Other Special Dates</Txt>
            <Txt style={{ fontSize: 11, color: ink(0.45), marginTop: 2 }}>Anniversary, birthdays or any date worth a special outfit</Txt>
          </View>
          <Pressable onPress={openDateSheet} accessibilityLabel="Add special date" hitSlop={8} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: gld(0.15), alignItems: 'center', justifyContent: 'center' }}>
            <Plus size={16} color={C.goldDark} />
          </Pressable>
        </View>

        {specialDates.length === 0 ? (
          <Txt style={{ fontSize: 13, color: ink(0.35), marginTop: 14 }}>No special dates added yet.</Txt>
        ) : (
          <View style={{ marginTop: 10 }}>
            {specialDates.map((d, i) => (
              <View key={d.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: roy(0.06) }}>
                <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: gld(0.12), alignItems: 'center', justifyContent: 'center' }}>
                  <CalendarHeart size={15} color={C.goldDark} strokeWidth={1.6} />
                </View>
                <View style={{ flex: 1 }}>
                  <Txt style={{ fontSize: 14, fontWeight: '500' }}>{d.label}</Txt>
                  <Txt style={{ fontSize: 12, color: ink(0.5) }}>{d.date}</Txt>
                </View>
                <Pressable onPress={() => removeSpecialDate(d.id)} hitSlop={8} accessibilityLabel={`Remove ${d.label}`}>
                  <Trash2 size={15} color={`${C.blush}b3`} />
                </Pressable>
              </View>
            ))}
          </View>
        )}
      </Card>

      {/* ------------------------------ B. BODY & SIZE ------------------------------ */}
      <View style={{ marginTop: 26 }}>
        <SectionTitle>Body &amp; Size Details</SectionTitle>
      </View>
      <Card>
        <CardHeader title="Height & weight" editing={editBody} onEdit={startBody} />
        {!editBody ? (
          <View style={{ flexDirection: 'row', marginTop: 6 }}>
            <View style={{ flex: 1 }}>
              <ReadRow label="Height" last value={user.heightCm !== undefined ? `${user.heightCm} cm  (${cmToFtIn(user.heightCm)})` : undefined} />
            </View>
            <View style={{ flex: 1 }}>
              <ReadRow label="Weight" last value={user.weightKg !== undefined ? `${user.weightKg} kg` : undefined} />
            </View>
          </View>
        ) : (
          <View style={{ marginTop: 14 }}>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <FieldLabel>Height (cm)</FieldLabel>
                <Field value={height} onChangeText={setHeight} placeholder="e.g. 160" keyboardType="decimal-pad" invalid={bodyTouched && !!heightErr} />
                {h !== undefined && !heightErr && <Txt style={{ fontSize: 11, color: ink(0.4), marginTop: 4 }}>≈ {cmToFtIn(h)}</Txt>}
                {bodyTouched && <ErrorText>{heightErr}</ErrorText>}
              </View>
              <View style={{ flex: 1 }}>
                <FieldLabel>Weight (kg)</FieldLabel>
                <Field value={weight} onChangeText={setWeight} placeholder="e.g. 58" keyboardType="decimal-pad" invalid={bodyTouched && !!weightErr} />
                {bodyTouched && <ErrorText>{weightErr}</ErrorText>}
              </View>
            </View>
            <SaveCancel onSave={saveBody} onCancel={() => setEditBody(false)} disabled={bodyTouched && (!!heightErr || !!weightErr)} />
          </View>
        )}
      </Card>

      {/* One centralised garment-measurement area; all profile actions live on SavedMeasurements. */}
      <Card style={{ marginTop: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Txt display style={{ fontSize: 16, fontWeight: '600' }}>Garment Measurements</Txt>
            <Txt style={{ fontSize: 11, color: ink(0.45), marginTop: 2 }}>One place for self-measured and Representative-measured profiles.</Txt>
          </View>
          <Ruler size={19} color={C.goldDark} />
        </View>
        <View style={{ marginTop: 8 }}>
          {GARMENT_ORDER.map((g, i) => {
            const list = byGarment[g];
            const latest = list[0];
            return (
              <Pressable key={g} onPress={() => navigate('/saved-measurements')} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: roy(0.06) }}>
                <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: gld(0.12), alignItems: 'center', justifyContent: 'center' }}><Ruler size={14} color={C.goldDark} /></View>
                <View style={{ flex: 1 }}>
                  <Txt style={{ fontSize: 13.5, fontWeight: '600' }}>{garmentInfo[g].title}</Txt>
                  <Txt style={{ fontSize: 10.5, color: ink(0.45), marginTop: 2 }}>{latest ? `${list.length} profile${list.length === 1 ? '' : 's'} · Latest: ${latest.name} · ${sourceLabel(latest.source)}` : 'No profile saved yet'}</Txt>
                </View>
                <ChevronRight size={15} color={roy(0.35)} />
              </Pressable>
            );
          })}
        </View>
        <Button variant="outline" fullWidth style={{ marginTop: 8 }} onPress={() => navigate('/saved-measurements')}>
          <Txt style={{ color: C.royal, fontSize: 14, fontWeight: '500' }}>Open Garment Measurement Manager</Txt>
        </Button>
        <Button fullWidth style={{ marginTop: 10 }} onPress={() => navigate('/book-measurement')}>
          <Txt style={{ color: '#fff', fontSize: 14, fontWeight: '600' }}>Book a CATTERFLY Representative</Txt>
        </Button>
      </Card>

      {/* Optional body-shape suggestion — separate from actual tailoring measurements. */}
      <Card style={{ marginTop: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Txt display style={{ fontSize: 16, fontWeight: '600' }}>Body Shape Suggestion</Txt>
            <Txt style={{ fontSize: 11, color: ink(0.45), marginTop: 3 }}>{user.bodyShapeProfile?.category ?? 'Optional measurement-based styling suggestion'}</Txt>
          </View>
          <Sparkles size={19} color={C.goldDark} />
        </View>
        <Txt style={{ fontSize: 11, color: ink(0.5), marginTop: 8 }}>Get optional design and garment-style ideas. This never changes your tailoring measurements.</Txt>
        <Button fullWidth variant="outline" style={{ marginTop: 12 }} onPress={() => navigate('/body-shape-suggestion')}>
          {user.bodyShapeProfile ? 'View or update suggestion' : 'Explore body shape suggestion'}
        </Button>
      </Card>

      {/* ------------------------------ add special date sheet ------------------------------ */}
      {dateSheet && (
        <Sheet visible onClose={() => setDateSheet(false)}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <Txt display style={{ fontSize: 18, fontWeight: '600' }}>Add a special date</Txt>
            <Pressable onPress={() => setDateSheet(false)} accessibilityLabel="Close" style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: roy(0.05), alignItems: 'center', justifyContent: 'center' }}>
              <X size={15} color={ink(0.5)} />
            </Pressable>
          </View>

          <FieldLabel>What is it?</FieldLabel>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {DATE_LABELS.map((l) => {
              const on = dateLabelKind === l;
              return (
                <Pressable key={l} onPress={() => setDateLabelKind(l)} style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: on ? C.gold : roy(0.12), backgroundColor: on ? gld(0.15) : '#fff' }}>
                  <Txt style={{ fontSize: 13, fontWeight: on ? '600' : '400', color: on ? C.goldDark : ink(0.65) }}>{l}</Txt>
                </Pressable>
              );
            })}
          </View>

          {dateLabelKind === 'Other' && (
            <View style={{ marginTop: 14 }}>
              <Field value={customLabel} onChangeText={setCustomLabel} placeholder="e.g. Mom's birthday, Graduation" invalid={dateTouched && !!labelErr} />
              {dateTouched && <ErrorText>{labelErr}</ErrorText>}
            </View>
          )}

          <View style={{ marginTop: 16 }}>
            <FieldLabel>Date</FieldLabel>
            <DateField value={dateValue} placeholder="Select date" onPress={() => setCalendar('special')} invalid={dateTouched && !!specialErr} />
            {dateTouched && <ErrorText>{specialErr}</ErrorText>}
          </View>

          <Button fullWidth style={{ marginTop: 20 }} onPress={addSpecialDate}>Save date</Button>

          {calendar === 'special' && (
            <CalendarPicker title={finalLabel ? `${finalLabel} date` : 'Select date'} value={dateValue} allowNoYear onSelect={setDateValue} onClose={() => setCalendar(null)} />
          )}
        </Sheet>
      )}

      {calendar === 'dob' && (
        <CalendarPicker title="Date of birth" value={dob} maxToday onSelect={setDob} onClose={() => setCalendar(null)} />
      )}

    </Page>
  );
}