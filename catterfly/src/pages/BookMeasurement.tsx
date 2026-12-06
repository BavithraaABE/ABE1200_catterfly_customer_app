// LOCATION: src/pages/BookMeasurement.tsx   (REPLACE the existing file)
// CHANGE (Representative Booking requirements check): everything else already existed (serviceability gate, date + slot pick,
//         confirm, booking tagged with user.customerId, Representative-measurement sync in MeasurementContext). What was MISSING:
//         the dates / time slots were not real availability. Now only AVAILABLE dates (inside a 30-day window) and AVAILABLE
//         time slots are selectable — past dates, past slots today, and slots the customer already holds are disabled, and the
//         list can come from the Representative/Admin API (AVAILABILITY_API_URL below). Booking is also blocked without a Customer ID.
// CHANGE (legal): a separate Safety Acknowledgement (10 individual, unticked checkboxes) must be completed before the visit request is
//         submitted; it is stored with the booking (customer ID, visit request ID, each status + time, wording/Terms version).
// CHANGE: Representative booking is blocked here too, whichever screen the customer came from (drawer, appointments sheet,
//         checkout, preferences…). Not checked -> location check first. Unsupported PIN / no NDA -> the "unavailable" message with
//         Self Measurement + Video Call only. The visit address PIN must also be supported (validated silently — no Check Availability button on this page).
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { ServiceabilityCheck } from '../components/ServiceabilityCheck';
import { RepresentativeUnavailable } from '../components/RepresentativeUnavailable';
import { useServiceability } from '../contexts/ServiceabilityContext';
import { useCart } from '../contexts/CartContext';
import { Page } from '../components/layout';
import { AddressForm, useAddressForm } from '../components/AddressForm'; // NEW (structured address + serviceability)
import { AppointmentFeeCard, APPOINTMENT_FEES, useAppointmentText } from '../components/AppointmentPayment'; // NEW (payment)
import { useMeasurement } from '../contexts/MeasurementContext';
import { useUser } from '../contexts/UserContext';
import { usePayment } from '../contexts/PaymentContext'; // NEW (payment)
import { useLanguage } from '../contexts/LanguageContext';
import { useNavigate } from '../nav/router';
import { VisitSafetyAcknowledgement, useVisitSafetyAck } from '../components/VisitSafetyAcknowledgement'; // NEW (legal)
import { C, fontFor, ink, roy, shadow } from '../theme';
import { Button, Txt } from '../ui';

const slots = ['9:00 AM - 11:00 AM', '11:00 AM - 1:00 PM', '2:00 PM - 4:00 PM', '4:00 PM - 6:00 PM'];
const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

/** How far ahead a Representative visit can be booked. */
const BOOKING_WINDOW_DAYS = 30;
/** >>> Representative/Admin API base URL (leave '' until ready — the page then uses the built-in slot list above) <<<
 *  GET `${AVAILABILITY_API_URL}/representative-availability?pincode=XXXXXX`
 *    -> { "dates": { "2026-12-05": ["9:00 AM - 11:00 AM", "2:00 PM - 4:00 PM"], "2026-12-06": [] } }
 *  Keys are local YYYY-MM-DD; values are the slots still free (labels must match `slots`). A date that is missing or empty is not bookable. */
const AVAILABILITY_API_URL = '';

function dateKey(d: Date) {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}
/** Start of a slot label such as "2:00 PM - 4:00 PM", in minutes from midnight. */
function slotStartMinutes(slot: string) {
  const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)/i.exec(slot);
  if (!m) return 0;
  let h = Number(m[1]) % 12;
  if (m[3].toUpperCase() === 'PM') h += 12;
  return h * 60 + Number(m[2]);
}
/** Same label BookMeasurement saves into Booking.date — used to spot a slot the customer already holds. */
function bookingDateLabel(d: Date) {
  return d.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
}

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
  const { bookAppointment, bookings } = useMeasurement();
  const { serviceChecked, representativeAvailable, isRepresentativePin, pincode: deliveryPin } = useServiceability();
  const { selectedDesign } = useCart();
  const [recheck, setRecheck] = useState(false);
  const { user } = useUser();
  const { t } = useLanguage();
  const { payNow, processing } = usePayment(); // NEW (payment)
  const pay = useAppointmentText(); // NEW (payment)
  const fee = APPOINTMENT_FEES.inPerson; // NEW (payment)
  const today = useMemo(() => startOfDay(new Date()), []);
  const [clientName, setClientName] = useState('');
  // No "Check Availability" button here — the location was already checked before this page opened. The PIN is pre-filled
  // from that check and validated against the service areas locally (visitPinOk below).
  const addressForm = useAddressForm({ pincode: deliveryPin }, { hideCheck: true });
  const [visibleMonth, setVisibleMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const safetyAck = useVisitSafetyAck(); // NEW (legal)
  const [remoteAvail, setRemoteAvail] = useState<Record<string, string[]> | null>(null); // null = no API -> built-in slots

  const lastBookable = useMemo(() => {
    const d = new Date(today);
    d.setDate(d.getDate() + BOOKING_WINDOW_DAYS);
    return d;
  }, [today]);

  // Pull live availability for the visit area from the Representative/Admin API (if configured).
  const availPin = addressForm.fields.pincode.length === 6 ? addressForm.fields.pincode : deliveryPin;
  useEffect(() => {
    if (!AVAILABILITY_API_URL || !availPin) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${AVAILABILITY_API_URL}/representative-availability?pincode=${encodeURIComponent(availPin)}`, { headers: { Accept: 'application/json' } });
        if (!res.ok) return;
        const json = await res.json();
        if (!cancelled && json?.dates && typeof json.dates === 'object') setRemoteAvail(json.dates as Record<string, string[]>);
      } catch {
        // offline — keep the built-in slot list
      }
    })();
    return () => { cancelled = true; };
  }, [availPin]);

  /** Slots that can still be booked on a date: not in the past, offered by the API (if any), not already held by this customer. */
  const availableSlotsFor = (d: Date): string[] => {
    if (startOfDay(d) < today || startOfDay(d) > lastBookable) return [];
    const offered = remoteAvail ? (remoteAvail[dateKey(d)] ?? []) : slots;
    const now = new Date();
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const label = bookingDateLabel(d);
    const held = new Set(bookings.filter((b) => b.mode !== 'video' && b.status !== 'rejected' && b.date === label).map((b) => b.timeSlot));
    return slots.filter((s) => offered.includes(s) && !held.has(s) && !(isSameDay(d, today) && slotStartMinutes(s) <= nowMin));
  };
  const isDateAvailable = (d: Date) => availableSlotsFor(d).length > 0;
  const availableSlots = selectedDate ? availableSlotsFor(selectedDate) : [];

  // a slot picked earlier may stop being available when the date or availability changes
  useEffect(() => {
    if (selectedSlot && !availableSlots.includes(selectedSlot)) setSelectedSlot(null);
  }, [selectedDate, remoteAvail, bookings]); // eslint-disable-line react-hooks/exhaustive-deps

  const prevMonthDisabled = visibleMonth <= new Date(today.getFullYear(), today.getMonth(), 1);
  const nextMonthDisabled = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 1) > lastBookable;

  const nameError = touched && clientName.trim().length < 2;
  const address = addressForm.fullAddress;
  // the visit address must be complete, pass the serviceability check AND be in an area with a Representative (NDA agreed)
  const visitPinOk = isRepresentativePin(addressForm.fields.pincode);
  const canConfirm = !!user.customerId && representativeAvailable && visitPinOk && clientName.trim().length >= 2 && addressForm.canSubmit && !!selectedDate && !!selectedSlot && availableSlots.includes(selectedSlot) && safetyAck.allAccepted;
  const monthCells = useMemo(() => buildMonthGrid(visibleMonth), [visibleMonth]);
  const monthLabel = visibleMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const formattedSelectedDate = selectedDate ? selectedDate.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) : null;

  // CHANGED: the appointment is booked only AFTER the payment succeeds.
  const confirm = () => {
    setTouched(true);
    if (!representativeAvailable || !visitPinOk || !canConfirm || !selectedDate || !selectedSlot || processing) return; // re-checked on submit
    const booking = {
      customerId: user.customerId,
      clientName: clientName.trim(),
      date: selectedDate.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' }),
      timeSlot: selectedSlot,
      address: addressForm.fullAddress,
      pincode: addressForm.fields.pincode,
      safetyAcknowledgement: safetyAck.buildRecord(user.customerId), // NEW (legal): status + time of every statement, versions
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

  // Mandatory: no Representative booking without a serviceable location + agreed NDA — whichever screen the customer came from.
  if (!representativeAvailable) {
    const goSelf = () => navigate('/self-measurement', selectedDesign ? { state: { forOrder: true } } : undefined);
    const goVideo = () => navigate('/video-call-measurement', selectedDesign ? { state: { forOrder: true } } : undefined);
    return (
      <Page title={t('bookMeasurementTitle')} contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32 }}>
        {serviceChecked && !recheck ? (
          <View style={{ gap: 12 }}>
            <RepresentativeUnavailable />
            <Button fullWidth onPress={goSelf}>Self Measurement</Button>
            <Button fullWidth variant="outline" onPress={goVideo}>Video Call Assistance</Button>
            <Pressable onPress={() => setRecheck(true)} hitSlop={8} style={{ alignItems: 'center', marginTop: 4 }}>
              <Txt style={{ fontSize: 12, fontWeight: '700', color: C.goldDark }}>Check a different location</Txt>
            </Pressable>
          </View>
        ) : (
          <View>
            <Txt display style={{ fontSize: 18, fontWeight: '700', color: C.royal }}>{t('serviceabilityHeading')}</Txt>
            <Txt style={{ fontSize: 12.5, color: ink(0.55), lineHeight: 18, marginTop: 6, marginBottom: 20 }}>Confirm your delivery location to see if a CATTERFLY Representative can visit you.</Txt>
          </View>
        )}
        {(!serviceChecked || recheck) && <ServiceabilityCheck />}
      </Page>
    );
  }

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
            <Pressable disabled={prevMonthDisabled} onPress={() => setVisibleMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))} style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}>
              <Txt style={{ fontSize: 18, color: prevMonthDisabled ? ink(0.2) : ink(0.6) }}>‹</Txt>
            </Pressable>
            <Txt style={{ fontSize: 14, fontWeight: '600' }}>{monthLabel}</Txt>
            <Pressable disabled={nextMonthDisabled} onPress={() => setVisibleMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))} style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}>
              <Txt style={{ fontSize: 18, color: nextMonthDisabled ? ink(0.2) : ink(0.6) }}>›</Txt>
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
              const disabled = !isDateAvailable(cellDate); // past, outside the window, or no free slot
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
        {!selectedDate ? (
          <Txt style={{ fontSize: 12, color: ink(0.5) }}>Select a date to see the available time slots.</Txt>
        ) : (
          <>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {slots.map((slot) => {
                const active = selectedSlot === slot;
                const free = availableSlots.includes(slot);
                return (
                  <Pressable
                    key={slot}
                    disabled={!free}
                    onPress={() => setSelectedSlot(slot)}
                    style={[{ width: '47%', borderRadius: 12, paddingVertical: 14, alignItems: 'center', borderWidth: 1, backgroundColor: active ? C.royal : '#fff', borderColor: active ? C.royal : roy(0.1), opacity: free ? 1 : 0.45 }, active && shadow(4, C.royal, 0.2)]}
                  >
                    <Txt style={{ fontSize: 12, fontWeight: '500', color: active ? C.goldLight : ink(0.7), textDecorationLine: free ? 'none' : 'line-through' }}>{slot}</Txt>
                    {!free && <Txt style={{ fontSize: 9, color: ink(0.45), marginTop: 2 }}>Not available</Txt>}
                  </Pressable>
                );
              })}
            </View>
            {availableSlots.length === 0 && (
              <Txt style={{ fontSize: 12, color: '#ef4444', marginTop: 8 }}>No time slots are available on this date. Please pick another date.</Txt>
            )}
          </>
        )}
      </View>

      <View style={{ marginTop: 28 }}>
        <StepLabel n={4} label={t('bookMeasurementDeliveryAddress')} />
        <AddressForm form={addressForm} />
        {addressForm.fields.pincode.length === 6 && !visitPinOk && (
          <View style={{ marginTop: 12 }}><RepresentativeUnavailable /></View>
        )}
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

      {/* NEW (legal): mandatory safety acknowledgement — separate, individual, unticked checkboxes */}
      <VisitSafetyAcknowledgement ack={safetyAck} showError={touched} />

      {/* NEW (payment): fee + payment method, right above the Pay button */}
      <AppointmentFeeCard fee={fee} needsApproval />
    </Page>
  );
}