// LOCATION: src/pages/VideoCallMeasurement.tsx   (REPLACE the existing file)
// CHANGE (Video Call Assistance requirements): the request form + preferred date/slot already existed. Added: optional "what do you need
//         help with" note, customer ID on the request, a unique SUPPORT TICKET ID after submit, and a live status screen
//         (Request received -> Scheduled by the support team | Not accepted) that also opens from My Appointments (state.id).
//         The call is no longer shown as "booked" — the admin / support team reviews it and schedules it. Needs the new MeasurementContext.
// CHANGE: when opened from an order (Measurement Choice), the booked screen has "Continue with my order" -> Order Review -> Checkout.
import React, { useMemo, useState } from 'react';
import { Calendar as CalendarIcon, Check, ChevronLeft, ChevronRight, Clock, Home, Pencil, Phone, Ticket, Trash2, User, Video, Wallet, X } from 'lucide-react-native';
import { Pressable, TextInput, View } from 'react-native';
import { Page } from '../components/layout';
import { AppointmentFeeCard, APPOINTMENT_FEES, useAppointmentText } from '../components/AppointmentPayment'; // NEW (payment)
import { useMeasurement, type Booking } from '../contexts/MeasurementContext';
import { usePayment } from '../contexts/PaymentContext'; // NEW (payment)
import { useCart } from '../contexts/CartContext';
import { useUser } from '../contexts/UserContext';
import { useLanguage, type TranslationKey } from '../contexts/LanguageContext';
import { useLocation, useNavigate, useSearchParams } from '../nav/router';
import { C, fontFor, gld, ink, roy, shadow } from '../theme';
import { Button, Txt } from '../ui';

const slots = ['9:00 AM - 9:30 AM', '11:00 AM - 11:30 AM', '2:00 PM - 2:30 PM', '4:00 PM - 4:30 PM', '6:00 PM - 6:30 PM'];
const WEEKDAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MAX_BOOKING_DAYS_AHEAD = 45;

// Ticket / appointment status wording (en + ta), used on the status screen and the appointment cards.
const TXT = {
  en: {
    ticket: 'Support ticket', status: 'Status', pending: 'Request received', approved: 'Scheduled', rejected: 'Not accepted',
    titlePending: 'Request Submitted', titleApproved: 'Video Call Scheduled', titleRejected: 'Request Not Accepted',
    descPending: 'Our support team will review your request and schedule your assistance. We will update you here and in Notifications.',
    descApproved: 'Your video call assistance is scheduled. We will send the call link to your number shortly before your slot.',
    descRejected: 'We could not schedule this request. Your fee will be refunded. You can submit a new request anytime.',
    preferred: 'Preferred slot', scheduledFor: 'Scheduled for', link: 'Call link', reason: 'Reason',
    availabilityHint: 'Pick the date and time you prefer. The support team will confirm or suggest the closest slot.',
    noteLabel: 'What do you need help with? (optional)', notePlaceholder: 'e.g. blouse measurements, not sure how to measure waist',
    newRequest: 'Submit another request',
  },
  ta: {
    ticket: 'ஆதரவு டிக்கெட்', status: 'நிலை', pending: 'கோரிக்கை பெறப்பட்டது', approved: 'திட்டமிடப்பட்டது', rejected: 'ஏற்கப்படவில்லை',
    titlePending: 'கோரிக்கை சமர்ப்பிக்கப்பட்டது', titleApproved: 'வீடியோ கால் திட்டமிடப்பட்டது', titleRejected: 'கோரிக்கை ஏற்கப்படவில்லை',
    descPending: 'எங்கள் ஆதரவு குழு உங்கள் கோரிக்கையை பரிசீலித்து உதவியை திட்டமிடும். இங்கும் அறிவிப்புகளிலும் தெரிவிப்போம்.',
    descApproved: 'உங்கள் வீடியோ கால் உதவி திட்டமிடப்பட்டுள்ளது. உங்கள் நேரத்திற்கு சற்று முன் கால் இணைப்பை உங்கள் எண்ணுக்கு அனுப்புவோம்.',
    descRejected: 'இந்தக் கோரிக்கையை திட்டமிட முடியவில்லை. உங்கள் கட்டணம் திருப்பித் தரப்படும். எப்போது வேண்டுமானாலும் புதிய கோரிக்கை அனுப்பலாம்.',
    preferred: 'விரும்பிய நேரம்', scheduledFor: 'திட்டமிட்ட நேரம்', link: 'கால் இணைப்பு', reason: 'காரணம்',
    availabilityHint: 'உங்களுக்கு வசதியான தேதி, நேரத்தை தேர்வு செய்யுங்கள். ஆதரவு குழு உறுதிசெய்யும் அல்லது அருகிலுள்ள நேரத்தை பரிந்துரைக்கும்.',
    noteLabel: 'என்ன உதவி தேவை? (விருப்பம்)', notePlaceholder: 'எ.கா. ரவிக்கை அளவீடு, இடுப்பளவு எடுப்பது தெரியவில்லை',
    newRequest: 'மற்றொரு கோரிக்கை அனுப்பு',
  },
} as const;

function startOfDay(d: Date) {
  const copy = new Date(d);
  copy.setHours(0, 0, 0, 0);
  return copy;
}
function isSameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}
function mondayIndex(date: Date) {
  return (date.getDay() + 6) % 7;
}
function buildMonthGrid(viewMonth: Date) {
  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const leadingBlanks = mondayIndex(firstOfMonth);
  const cells: (Date | null)[] = [];
  for (let i = 0; i < leadingBlanks; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (Date | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}
function toISODate(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
function formatDisplayDate(date: Date) {
  return `${MONTH_NAMES[date.getMonth()].slice(0, 3)} ${date.getDate()}, ${date.getFullYear()}`;
}

function SummaryRow({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: roy(0.06) }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: gld(0.15), alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={13} color={C.goldDark} />
        </View>
        <Txt style={{ fontSize: 12, color: ink(0.5) }}>{label}</Txt>
      </View>
      <Txt style={{ fontSize: 12, fontWeight: '600', textAlign: 'right' }}>{value}</Txt>
    </View>
  );
}

function AppointmentCard({
  appt,
  onSave,
  onDelete,
  t,
}: {
  appt: Booking;
  onSave: (id: string, date: string, timeSlot: string) => void;
  onDelete: (id: string) => void;
  t: (key: TranslationKey) => string;
}) {
  const [mode, setMode] = useState<'view' | 'edit' | 'delete'>('view');
  const [draftSlot, setDraftSlot] = useState(appt.timeSlot);

  if (mode === 'delete') {
    return (
      <View style={{ borderRadius: 16, borderWidth: 1, borderColor: '#fecaca', backgroundColor: '#fef2f2', paddingHorizontal: 16, paddingVertical: 16 }}>
        <Txt style={{ fontSize: 12, fontWeight: '500', marginBottom: 12 }}>{t('videoCallDeleteConfirm')}</Txt>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable onPress={() => setMode('view')} style={{ flex: 1, borderRadius: 12, paddingVertical: 10, alignItems: 'center', borderWidth: 1, borderColor: roy(0.15), backgroundColor: '#fff' }}>
            <Txt style={{ fontSize: 12, fontWeight: '600' }}>{t('cancel')}</Txt>
          </Pressable>
          <Pressable onPress={() => onDelete(appt.id)} style={{ flex: 1, borderRadius: 12, paddingVertical: 10, alignItems: 'center', backgroundColor: '#ef4444' }}>
            <Txt style={{ fontSize: 12, fontWeight: '600', color: '#fff' }}>{t('delete')}</Txt>
          </Pressable>
        </View>
      </View>
    );
  }

  if (mode === 'edit') {
    return (
      <View style={[{ borderRadius: 16, borderWidth: 1, borderColor: gld(0.3), backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 16 }, shadow(3, C.royal, 0.06)]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <Txt style={{ fontSize: 11, fontWeight: '600', color: C.goldDark, textTransform: 'uppercase', letterSpacing: 0.5 }}>{t('videoCallEditAppointment')}</Txt>
          <Pressable onPress={() => setMode('view')} style={{ width: 24, height: 24, alignItems: 'center', justifyContent: 'center' }}>
            <X size={13} color={ink(0.4)} />
          </Pressable>
        </View>
        <Txt style={{ fontSize: 10, fontWeight: '500', color: ink(0.5), textTransform: 'uppercase', marginBottom: 6 }}>{t('videoCallSelectTimeSlot')}</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
          {slots.map((slot) => {
            const active = draftSlot === slot;
            return (
              <Pressable key={slot} onPress={() => setDraftSlot(slot)} style={{ width: '47%', borderRadius: 10, paddingVertical: 8, alignItems: 'center', borderWidth: 1, backgroundColor: active ? C.royal : '#fff', borderColor: active ? C.royal : roy(0.1) }}>
                <Txt style={{ fontSize: 11, fontWeight: '500', color: active ? C.goldLight : ink(0.7) }}>{slot}</Txt>
              </Pressable>
            );
          })}
        </View>
        <Pressable
          onPress={() => {
            onSave(appt.id, appt.date, draftSlot);
            setMode('view');
          }}
          style={{ borderRadius: 12, paddingVertical: 10, alignItems: 'center', backgroundColor: C.goldDark }}
        >
          <Txt style={{ fontSize: 12, fontWeight: '700', color: '#fff' }}>{t('videoCallSaveChanges')}</Txt>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={{ borderRadius: 16, backgroundColor: roy(0.03), borderWidth: 1, borderColor: roy(0.1), paddingHorizontal: 16, paddingVertical: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {appt.mode === 'video' ? <Video size={12} color={C.royal} /> : <User size={12} color={C.royal} />}
          <Txt style={{ fontSize: 11, fontWeight: '600' }}>{appt.clientName}{appt.ticketId ? ` · ${appt.ticketId}` : ''}</Txt>
        </View>
        <View style={{ borderRadius: 999, backgroundColor: gld(0.15), paddingHorizontal: 8, paddingVertical: 2 }}>
          <Txt style={{ fontSize: 10, fontWeight: '500', color: C.goldDark }}>{appt.date}</Txt>
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Clock size={11} color={ink(0.6)} />
          <Txt style={{ fontSize: 11, color: ink(0.6) }}>{appt.timeSlot}</Txt>
        </View>
        <View style={{ flexDirection: 'row', gap: 4 }}>
          {/* the time can only be changed while the request is still waiting for the support team */}
          {appt.status === 'pending' && (
            <Pressable onPress={() => setMode('edit')} style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }}>
              <Pencil size={13} color={ink(0.45)} />
            </Pressable>
          )}
          <Pressable onPress={() => setMode('delete')} style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }}>
            <Trash2 size={13} color={ink(0.45)} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

export default function VideoCallMeasurement() {
  const navigate = useNavigate();
  const location = useLocation();
  const [query] = useSearchParams();
  const linkedId = query.get('id'); // set when opened from a notification
  const { bookAppointment, bookings, updateBooking, deleteBooking } = useMeasurement();
  const { t, language } = useLanguage();
  const tx = TXT[language as 'en' | 'ta'] ?? TXT.en;
  const { user } = useUser();
  const { payNow, processing } = usePayment(); // NEW (payment)
  const pay = useAppointmentText(); // NEW (payment)
  const fee = APPOINTMENT_FEES.video; // NEW (payment)
  const { selectedDesign, setMeasurementOption } = useCart();
  const navState = location.state as { profileName?: string; forOrder?: boolean; id?: string } | undefined;
  const profileName: string | undefined = navState?.profileName;
  // true when the customer came here from an order (Measurement Choice), not from their profile
  const forOrder = (!!navState?.forOrder || !!linkedId) && !!selectedDesign;
  const today = useMemo(() => startOfDay(new Date()), []);
  const maxDate = useMemo(() => {
    const d = new Date(today);
    d.setDate(d.getDate() + MAX_BOOKING_DAYS_AHEAD);
    return d;
  }, [today]);
  const [clientName, setClientName] = useState(profileName ?? '');
  const [contactNumber, setContactNumber] = useState('');
  const [viewMonth, setViewMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState<Date>(today);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const [note, setNote] = useState('');
  // id of the request being shown on the status screen (opened from My Appointments, or just submitted)
  const [requestId, setRequestId] = useState<string | null>(navState?.id ?? linkedId ?? null);
  const request = requestId ? bookings.find((b) => b.id === requestId && b.mode === 'video') ?? null : null;
  const isDone = !!request;

  const nameError = touched && clientName.trim().length < 2;
  const contactError = touched && !/^\d{10}$/.test(contactNumber.trim());
  const canConfirm = !!user.customerId && clientName.trim().length >= 2 && /^\d{10}$/.test(contactNumber.trim()) && !!selectedSlot;
  const weeks = useMemo(() => buildMonthGrid(viewMonth), [viewMonth]);
  const canGoPrevMonth = viewMonth.getFullYear() > today.getFullYear() || (viewMonth.getFullYear() === today.getFullYear() && viewMonth.getMonth() > today.getMonth());
  const canGoNextMonth = viewMonth.getFullYear() < maxDate.getFullYear() || (viewMonth.getFullYear() === maxDate.getFullYear() && viewMonth.getMonth() < maxDate.getMonth());
  const isSelectable = (date: Date) => date >= today && date <= maxDate;
  const formattedSelectedDate = `${MONTH_NAMES[selectedDate.getMonth()].slice(0, 3)} ${selectedDate.getDate()}, ${selectedDate.getFullYear()}`;

  // CHANGED: the video call is booked only AFTER the payment succeeds.
  const confirm = () => {
    setTouched(true);
    if (!user.customerId || !canConfirm || !selectedSlot || processing) return;
    const slot = selectedSlot;
    payNow(fee, () => {
      // creates the support ticket (unique ticket ID) and sends it to the admin / support team for review + scheduling
      const id = bookAppointment({ mode: 'video', customerId: user.customerId, clientName: clientName.trim(), contactNumber: contactNumber.trim(), requestNote: note.trim() || undefined, date: formattedSelectedDate, timeSlot: slot, pincode: '' });
      setRequestId(id);
    });
  };
  const backToMeasurements = () => navigate('/self-measurement', { replace: true });
  // From an order: the video-call fit check is booked, so carry on to Order Review -> Checkout (same as an in-person booking).
  const continueOrder = () => {
    setMeasurementOption('self');
    navigate('/order-review', { replace: true });
  };
  const backToHome = () => navigate('/home', { replace: true });

  if (isDone && request) {
    const st = request.status;
    const title = st === 'pending' ? tx.titlePending : st === 'approved' ? tx.titleApproved : tx.titleRejected;
    const desc = st === 'pending' ? tx.descPending : st === 'approved' ? tx.descApproved : tx.descRejected;
    const statusLabel = st === 'pending' ? tx.pending : st === 'approved' ? tx.approved : tx.rejected;
    return (
      <Page title={t('videoCallTitle')} contentStyle={{ paddingHorizontal: 20, paddingTop: 60, paddingBottom: 40, alignItems: 'center' }}>
        <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: gld(0.15), alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
          {st === 'pending' ? <Clock size={28} color={C.goldDark} /> : st === 'approved' ? <Check size={28} color={C.goldDark} /> : <X size={28} color="#ef4444" />}
        </View>
        <Txt display style={{ fontSize: 20, fontWeight: '600', textAlign: 'center' }}>{title}</Txt>
        <Txt style={{ fontSize: 14, color: ink(0.5), marginTop: 8, textAlign: 'center', maxWidth: 300, lineHeight: 20 }}>{desc}</Txt>

        <View style={[{ borderRadius: 16, backgroundColor: '#fff', borderWidth: 1, borderColor: gld(0.2), paddingHorizontal: 20, paddingVertical: 16, width: '100%', marginTop: 32 }, shadow(3, C.royal, 0.05)]}>
          <Txt style={{ fontSize: 10, fontWeight: '600', color: C.goldDark, textTransform: 'uppercase', letterSpacing: 1.2, marginBottom: 4 }}>{t('videoCallAppointmentSummary')}</Txt>
          <SummaryRow icon={Ticket} label={tx.ticket} value={request.ticketId ?? '—'} />
          <SummaryRow icon={Check} label={tx.status} value={statusLabel} />
          <SummaryRow icon={User} label={t('videoCallClient')} value={request.clientName ?? ''} />
          <SummaryRow icon={Phone} label={t('videoCallContact')} value={request.contactNumber ?? ''} />
          {st === 'approved' ? (
            <>
              <SummaryRow icon={CalendarIcon} label={tx.scheduledFor} value={request.scheduledDate ?? request.date} />
              <SummaryRow icon={Clock} label={t('videoCallTime')} value={request.scheduledSlot ?? request.timeSlot} />
              {!!request.meetingLink && <SummaryRow icon={Video} label={tx.link} value={request.meetingLink} />}
            </>
          ) : (
            <>
              <SummaryRow icon={CalendarIcon} label={tx.preferred} value={request.preferredDate ?? request.date} />
              <SummaryRow icon={Clock} label={t('videoCallTime')} value={request.preferredSlot ?? request.timeSlot} />
            </>
          )}
          {st === 'rejected' && !!request.rejectionReason && <SummaryRow icon={X} label={tx.reason} value={request.rejectionReason} />}
          {/* NEW (payment) */}
          <SummaryRow icon={Wallet} label={pay.feePaid} value={`₹${fee.toLocaleString('en-IN')}`} />
        </View>

        {bookings.length > 0 && (
          <View style={{ width: '100%', marginTop: 32 }}>
            <Txt style={{ fontSize: 11, fontWeight: '600', color: ink(0.5), textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 12 }}>{t('videoCallYourAppointments')}</Txt>
            <View style={{ gap: 12 }}>
              {bookings.map((appt) => (
                <AppointmentCard key={appt.id} appt={appt} onSave={(id, date, timeSlot) => updateBooking(id, { date, timeSlot })} onDelete={(id) => deleteBooking(id)} t={t} />
              ))}
            </View>
          </View>
        )}

        <View style={{ width: '100%', gap: 10, marginTop: 32 }}>
          {st === 'rejected' && <Button fullWidth onPress={() => setRequestId(null)}>{tx.newRequest}</Button>}
          {forOrder && st !== 'rejected' ? (
            <>
              <Button fullWidth onPress={continueOrder}>Continue with my order</Button>
              <Button variant="outline" fullWidth onPress={backToMeasurements}>{t('videoCallBackToMeasurements')}</Button>
            </>
          ) : (
            <Button fullWidth onPress={backToMeasurements}>{t('videoCallBackToMeasurements')}</Button>
          )}
          <Pressable onPress={backToHome} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 14, borderRadius: 16, borderWidth: 1, borderColor: roy(0.15), backgroundColor: '#fff' }}>
            <Home size={15} color={C.goldDark} />
            <Txt style={{ fontSize: 14, fontWeight: '600' }}>{t('backToHome')}</Txt>
          </Pressable>
        </View>
      </Page>
    );
  }

  return (
    <Page
      title={t('videoCallTitle')}
      contentStyle={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: 24 }}
      bottom={
        <Button fullWidth disabled={!canConfirm || processing} onPress={confirm}>
          {processing ? pay.processing : `${pay.bookPayVideo} · ₹${fee.toLocaleString('en-IN')}`}
        </Button>
      }
    >
      <Txt display style={{ fontSize: 17, fontWeight: '600' }}>{t('videoCallHeading')}</Txt>
      <Txt style={{ fontSize: 12, color: ink(0.5), marginTop: 4, marginBottom: 20 }}>{t('videoCallSubheading')}</Txt>

      <View style={{ borderRadius: 16, backgroundColor: roy(0.04), borderWidth: 1, borderColor: roy(0.1), paddingHorizontal: 16, paddingVertical: 16, marginBottom: 28 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: roy(0.1), alignItems: 'center', justifyContent: 'center' }}>
            <Video size={15} color={C.royal} />
          </View>
          <Txt style={{ fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 }}>{t('videoCallHowItWorks')}</Txt>
        </View>
        <View style={{ gap: 6 }}>
          {[t('videoCallStep1'), t('videoCallStep2'), t('videoCallStep3')].map((step, i) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
              <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: gld(0.2), alignItems: 'center', justifyContent: 'center', marginTop: 2 }}>
                <Txt style={{ fontSize: 9, fontWeight: '700', color: C.goldDark }}>{i + 1}</Txt>
              </View>
              <Txt style={{ fontSize: 12, color: ink(0.7), flex: 1, lineHeight: 17 }}>{step}</Txt>
            </View>
          ))}
        </View>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: C.royal, alignItems: 'center', justifyContent: 'center' }}>
          <Txt style={{ fontSize: 10, fontWeight: '700', color: C.goldLight }}>1</Txt>
        </View>
        <Txt style={{ fontSize: 11, fontWeight: '500', color: ink(0.6), textTransform: 'uppercase', letterSpacing: 0.5 }}>{t('videoCallClientName')}</Txt>
      </View>
      <TextInput
        value={clientName}
        onChangeText={setClientName}
        onBlur={() => setTouched(true)}
        placeholder={t('videoCallNamePlaceholder')}
        placeholderTextColor={ink(0.3)}
        style={{ borderRadius: 16, borderWidth: 1, borderColor: nameError ? '#fca5a5' : roy(0.15), backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 14, fontSize: 14, fontFamily: fontFor(400, false), color: C.royalDark }}
      />
      {nameError && <Txt style={{ fontSize: 11, color: '#ef4444', marginTop: 6, marginLeft: 4 }}>{t('bookMeasurementNameError')}</Txt>}

      <View style={{ marginTop: 28 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: C.royal, alignItems: 'center', justifyContent: 'center' }}>
            <Txt style={{ fontSize: 10, fontWeight: '700', color: C.goldLight }}>2</Txt>
          </View>
          <Txt style={{ fontSize: 11, fontWeight: '500', color: ink(0.6), textTransform: 'uppercase', letterSpacing: 0.5 }}>{t('videoCallContactNumber')}</Txt>
        </View>
        <TextInput
          value={contactNumber}
          onChangeText={(v) => setContactNumber(v.replace(/\D/g, '').slice(0, 10))}
          onBlur={() => setTouched(true)}
          placeholder={t('videoCallContactPlaceholder')}
          placeholderTextColor={ink(0.3)}
          keyboardType="phone-pad"
          style={{ borderRadius: 16, borderWidth: 1, borderColor: contactError ? '#fca5a5' : roy(0.15), backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 14, fontSize: 14, fontFamily: fontFor(400, false), color: C.royalDark }}
        />
        {contactError && <Txt style={{ fontSize: 11, color: '#ef4444', marginTop: 6, marginLeft: 4 }}>{t('videoCallContactError')}</Txt>}
      </View>

      <View style={{ marginTop: 28 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: C.royal, alignItems: 'center', justifyContent: 'center' }}>
            <Txt style={{ fontSize: 10, fontWeight: '700', color: C.goldLight }}>3</Txt>
          </View>
          <Txt style={{ fontSize: 11, fontWeight: '500', color: ink(0.6), textTransform: 'uppercase', letterSpacing: 0.5 }}>{t('videoCallSelectDate')}</Txt>
        </View>
        <Txt style={{ fontSize: 11.5, color: ink(0.5), lineHeight: 16, marginBottom: 10 }}>{tx.availabilityHint}</Txt>
        <View style={[{ borderRadius: 16, backgroundColor: '#fff', borderWidth: 1, borderColor: roy(0.1), padding: 16 }, shadow(2, C.royal, 0.05)]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <Pressable onPress={() => canGoPrevMonth && setViewMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))} style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }}>
              <ChevronLeft size={17} color={canGoPrevMonth ? C.royal : ink(0.2)} />
            </Pressable>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <CalendarIcon size={13} color={C.goldDark} />
              <Txt style={{ fontSize: 14, fontWeight: '600' }}>{MONTH_NAMES[viewMonth.getMonth()]} {viewMonth.getFullYear()}</Txt>
            </View>
            <Pressable onPress={() => canGoNextMonth && setViewMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))} style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }}>
              <ChevronRight size={17} color={canGoNextMonth ? C.royal : ink(0.2)} />
            </Pressable>
          </View>
          <View style={{ flexDirection: 'row', marginBottom: 4 }}>
            {WEEKDAY_LABELS.map((label, i) => (
              <Txt key={i} style={{ flex: 1, textAlign: 'center', fontSize: 10, fontWeight: '500', color: ink(0.35), paddingVertical: 6 }}>{label}</Txt>
            ))}
          </View>
          {weeks.map((week, wi) => (
            <View key={wi} style={{ flexDirection: 'row', gap: 4, marginBottom: 4 }}>
              {week.map((date, di) => {
                if (!date) return <View key={di} style={{ flex: 1, aspectRatio: 1 }} />;
                const selectable = isSelectable(date);
                const selected = isSameDay(date, selectedDate);
                const isToday = isSameDay(date, today);
                return (
                  <Pressable
                    key={di}
                    disabled={!selectable}
                    onPress={() => setSelectedDate(date)}
                    style={{ flex: 1, aspectRatio: 1, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: selected ? C.royal : 'transparent' }}
                  >
                    <Txt style={{ fontSize: 12, fontWeight: '500', color: selected ? C.goldLight : selectable ? C.royalDark : ink(0.15) }}>{date.getDate()}</Txt>
                    {isToday && !selected && <View style={{ position: 'absolute', bottom: 4, width: 4, height: 4, borderRadius: 2, backgroundColor: C.goldDark }} />}
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      </View>

      <View style={{ marginTop: 28 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: C.royal, alignItems: 'center', justifyContent: 'center' }}>
            <Txt style={{ fontSize: 10, fontWeight: '700', color: C.goldLight }}>4</Txt>
          </View>
          <Txt style={{ fontSize: 11, fontWeight: '500', color: ink(0.6), textTransform: 'uppercase', letterSpacing: 0.5 }}>{t('videoCallSelectTimeSlot')}</Txt>
        </View>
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
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: C.royal, alignItems: 'center', justifyContent: 'center' }}>
            <Txt style={{ fontSize: 10, fontWeight: '700', color: C.goldLight }}>5</Txt>
          </View>
          <Txt style={{ fontSize: 11, fontWeight: '500', color: ink(0.6), textTransform: 'uppercase', letterSpacing: 0.5 }}>{tx.noteLabel}</Txt>
        </View>
        <TextInput
          value={note}
          onChangeText={(v) => setNote(v.slice(0, 300))}
          placeholder={tx.notePlaceholder}
          placeholderTextColor={ink(0.3)}
          multiline
          style={{ borderRadius: 16, borderWidth: 1, borderColor: roy(0.15), backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 14, fontSize: 14, minHeight: 80, textAlignVertical: 'top', fontFamily: fontFor(400, false), color: C.royalDark }}
        />
      </View>

      {(clientName || selectedSlot) && (
        <View style={{ marginTop: 28, borderRadius: 16, backgroundColor: roy(0.04), borderWidth: 1, borderColor: roy(0.1), paddingHorizontal: 16, paddingVertical: 16 }}>
          <Txt style={{ fontSize: 11, fontWeight: '500', color: ink(0.5), textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>{t('videoCallAppointmentSummary')}</Txt>
          <View style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Txt style={{ fontSize: 12, color: ink(0.5) }}>{t('videoCallClient')}</Txt>
              <Txt style={{ fontSize: 12, fontWeight: '600' }}>{clientName || '—'}</Txt>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Txt style={{ fontSize: 12, color: ink(0.5) }}>{t('videoCallContact')}</Txt>
              <Txt style={{ fontSize: 12, fontWeight: '600' }}>{contactNumber || '—'}</Txt>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Txt style={{ fontSize: 12, color: ink(0.5) }}>{t('videoCallDate')}</Txt>
              <Txt style={{ fontSize: 12, fontWeight: '600' }}>{formattedSelectedDate}</Txt>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Txt style={{ fontSize: 12, color: ink(0.5) }}>{t('videoCallTime')}</Txt>
              <Txt style={{ fontSize: 12, fontWeight: '600' }}>{selectedSlot || '—'}</Txt>
            </View>
          </View>
        </View>
      )}

      {/* NEW (payment): fee + payment method, right above the Pay button */}
      <AppointmentFeeCard fee={fee} />
    </Page>
  );
}
void toISODate;
void formatDisplayDate;