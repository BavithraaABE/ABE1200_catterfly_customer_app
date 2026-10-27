// LOCATION: src/pages/BookMeasurement.tsx   (REPLACE the existing file)
import React, { useMemo, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Page } from '../components/layout';
import { AddressForm, useAddressForm } from '../components/AddressForm'; // NEW (structured address + serviceability)
import { AppointmentFeeCard, APPOINTMENT_FEES, useAppointmentText } from '../components/AppointmentPayment'; // NEW (payment)
import { useMeasurement } from '../contexts/MeasurementContext';
import { usePayment } from '../contexts/PaymentContext'; // NEW (payment)
import { useLanguage } from '../contexts/LanguageContext';
import { useNavigate } from '../nav/router';
import { C, fontFor, ink, roy, shadow } from '../theme';
import { Button, Txt } from '../ui';

const slots = ['9:00 AM - 11:00 AM', '11:00 AM - 1:00 PM', '2:00 PM - 4:00 PM', '4:00 PM - 6:00 PM'];
const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function startOfDay(d: Date) {
  const nd = new Date(d);
  nd.setHours(0, 0, 0, 0);
  return nd;
}
function isSameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}
function buildMonthGrid(monthDate: Date) {
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  const startWeekday = firstOfMonth.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (Date | null)[] = [];
  for (let i = 0; i < startWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function StepLabel({ n, label }: { n: number; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
      <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: C.royal, alignItems: 'center', justifyContent: 'center' }}>
        <Txt style={{ fontSize: 10, fontWeight: '700', color: C.goldLight }}>{n}</Txt>
      </View>
      <Txt style={{ fontSize: 11, fontWeight: '500', color: ink(0.6), textTransform: 'uppercase', letterSpacing: 0.5 }}>{label}</Txt>
    </View>
  );
}

export default function BookMeasurement() {
  const navigate = useNavigate();
  const { bookAppointment } = useMeasurement();
  const { t } = useLanguage();
  const { payNow, processing } = usePayment(); // NEW (payment)
  const pay = useAppointmentText(); // NEW (payment)
  const fee = APPOINTMENT_FEES.inPerson; // NEW (payment)
  const today = useMemo(() => startOfDay(new Date()), []);
  const [clientName, setClientName] = useState('');
  // allowUnverified: the customer is never blocked by the availability check; the admin panel approves the address after the request
  const addressForm = useAddressForm({}, { allowUnverified: true });
  const [visibleMonth, setVisibleMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);

  const nameError = touched && clientName.trim().length < 2;
  const address = addressForm.fullAddress;
  // the address only has to be complete. Whether we can visit it is approved in the admin panel, not here.
  const canConfirm = clientName.trim().length >= 2 && addressForm.canSubmit && !!selectedDate && !!selectedSlot;
  const monthCells = useMemo(() => buildMonthGrid(visibleMonth), [visibleMonth]);
  const monthLabel = visibleMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const isPastDate = (d: Date) => startOfDay(d) < today;
  const formattedSelectedDate = selectedDate ? selectedDate.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) : null;

  // CHANGED: the appointment is booked only AFTER the payment succeeds.
  const confirm = () => {
    setTouched(true);
    if (!canConfirm || !selectedDate || !selectedSlot || processing) return;
    const booking = {
      clientName: clientName.trim(),
      date: selectedDate.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' }),
      timeSlot: selectedSlot,
      address: addressForm.fullAddress,
      pincode: addressForm.fields.pincode,
      addressDetails: {
        doorNo: addressForm.fields.doorNo.trim(),
        building: addressForm.fields.building.trim(),
        street: addressForm.fields.street.trim(),
        area: addressForm.fields.area.trim(),
        city: addressForm.fields.city.trim(),
        state: addressForm.fields.state.trim(),
        pincode: addressForm.fields.pincode.trim(),
        landmark: addressForm.fields.landmark.trim(),
        instructions: addressForm.fields.instructions.trim() || undefined,
      },
    };
    payNow(fee, () => {
      const id = bookAppointment(booking); // goes to the admin for approval (status: pending)
      // CHANGED: show the "waiting for approval" status screen first (it then sends the customer back to
      // their order journey) instead of jumping to Order Review, which may still be empty.
      navigate('/appointment-confirmed', { replace: true, state: { id } });
    });
  };

  return (
    <Page
      title={t('bookMeasurementTitle')}
      contentStyle={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: 24 }}
      bottom={
        <Button fullWidth disabled={!canConfirm || processing} onPress={confirm}>
          {processing ? pay.processing : `${pay.bookPay} · ₹${fee.toLocaleString('en-IN')}`}
        </Button>
      }
    >
      <Txt display style={{ fontSize: 17, fontWeight: '600' }}>{t('bookMeasurementHeading')}</Txt>
      <Txt style={{ fontSize: 12, color: ink(0.5), marginTop: 4, marginBottom: 20 }}>{t('bookMeasurementSubheading')}</Txt>

      <StepLabel n={1} label={t('bookMeasurementClientName')} />
      <TextInput
        value={clientName}
        onChangeText={setClientName}
        onBlur={() => setTouched(true)}
        placeholder={t('bookMeasurementNamePlaceholder')}
        placeholderTextColor={ink(0.3)}
        style={{ borderRadius: 16, borderWidth: 1, borderColor: nameError ? '#fca5a5' : roy(0.15), backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 14, fontSize: 14, fontFamily: fontFor(400, false), color: C.royalDark }}
      />
      {nameError && <Txt style={{ fontSize: 11, color: '#ef4444', marginTop: 6, marginLeft: 4 }}>{t('bookMeasurementNameError')}</Txt>}

      <View style={{ marginTop: 28 }}>
        <StepLabel n={2} label={t('bookMeasurementSelectDate')} />
        <View style={{ borderRadius: 16, borderWidth: 1, borderColor: roy(0.1), backgroundColor: '#fff', paddingHorizontal: 12, paddingVertical: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, paddingHorizontal: 4 }}>
            <Pressable onPress={() => setVisibleMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))} style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}>
              <Txt style={{ fontSize: 18, color: ink(0.6) }}>‹</Txt>
            </Pressable>
            <Txt style={{ fontSize: 14, fontWeight: '600' }}>{monthLabel}</Txt>
            <Pressable onPress={() => setVisibleMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))} style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}>
              <Txt style={{ fontSize: 18, color: ink(0.6) }}>›</Txt>
            </Pressable>
          </View>
          <View style={{ flexDirection: 'row', marginBottom: 4 }}>
            {WEEKDAYS.map((w, i) => (
              <Txt key={`${w}-${i}`} style={{ flex: 1, textAlign: 'center', fontSize: 10, fontWeight: '500', color: ink(0.4), paddingVertical: 4 }}>{w}</Txt>
            ))}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {monthCells.map((cellDate, i) => {
              if (!cellDate) return <View key={`empty-${i}`} style={{ width: `${100 / 7}%`, height: 36 }} />;
              const disabled = isPastDate(cellDate);
              const selected = !!(selectedDate && isSameDay(cellDate, selectedDate));
              const isToday = isSameDay(cellDate, today);
              return (
                <View key={cellDate.toISOString()} style={{ width: `${100 / 7}%`, alignItems: 'center', marginBottom: 4 }}>
                  <Pressable
                    disabled={disabled}
                    onPress={() => setSelectedDate(cellDate)}
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 16,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: selected ? C.royal : 'transparent',
                      borderWidth: !selected && isToday ? 1 : 0,
                      borderColor: roy(0.4),
                    }}
                  >
                    <Txt style={{ fontSize: 12, fontWeight: '500', color: selected ? C.goldLight : disabled ? ink(0.2) : C.royalDark }}>{cellDate.getDate()}</Txt>
                  </Pressable>
                </View>
              );
            })}
          </View>
        </View>
      </View>

      <View style={{ marginTop: 28 }}>
        <StepLabel n={3} label={t('bookMeasurementSelectTimeSlot')} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {slots.map((slot) => {
            const active = selectedSlot === slot;
            return (
              <Pressable
                key={slot}
                onPress={() => setSelectedSlot(slot)}
                style={[{ width: '47%', borderRadius: 12, paddingVertical: 14, alignItems: 'center', borderWidth: 1, backgroundColor: active ? C.royal : '#fff', borderColor: active ? C.royal : roy(0.1) }, active && shadow(4, C.royal, 0.2)]}
              >
                <Txt style={{ fontSize: 12, fontWeight: '500', color: active ? C.goldLight : ink(0.7) }}>{slot}</Txt>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={{ marginTop: 28 }}>
        <StepLabel n={4} label={t('bookMeasurementDeliveryAddress')} />
        <AddressForm form={addressForm} />
      </View>

      {(clientName || selectedSlot || selectedDate || addressForm.fields.doorNo) && (
        <View style={{ marginTop: 28, borderRadius: 16, backgroundColor: roy(0.04), borderWidth: 1, borderColor: roy(0.1), paddingHorizontal: 16, paddingVertical: 16 }}>
          <Txt style={{ fontSize: 11, fontWeight: '500', color: ink(0.5), textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>{t('bookMeasurementAppointmentSummary')}</Txt>
          <View style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Txt style={{ fontSize: 12, color: ink(0.5) }}>{t('bookMeasurementClient')}</Txt>
              <Txt style={{ fontSize: 12, fontWeight: '600' }}>{clientName || '—'}</Txt>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Txt style={{ fontSize: 12, color: ink(0.5) }}>{t('bookMeasurementDate')}</Txt>
              <Txt style={{ fontSize: 12, fontWeight: '600' }}>{formattedSelectedDate || '—'}</Txt>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Txt style={{ fontSize: 12, color: ink(0.5) }}>{t('bookMeasurementTime')}</Txt>
              <Txt style={{ fontSize: 12, fontWeight: '600' }}>{selectedSlot || '—'}</Txt>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
              <Txt style={{ fontSize: 12, color: ink(0.5) }}>{t('bookMeasurementDeliveryAddress')}</Txt>
              <Txt style={{ fontSize: 12, fontWeight: '600', flex: 1, textAlign: 'right' }}>{addressForm.complete ? address : '—'}</Txt>
            </View>
          </View>
        </View>
      )}

      {/* NEW (payment): fee + payment method, right above the Pay button */}
      <AppointmentFeeCard fee={fee} needsApproval />
    </Page>
  );
}