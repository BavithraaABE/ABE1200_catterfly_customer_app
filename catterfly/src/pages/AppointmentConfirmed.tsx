// LOCATION: src/pages/AppointmentConfirmed.tsx   (REPLACE the file you added last time)
//
// Status screen for a doorstep-measurement appointment. Every appointment is approved by the admin:
//   pending  -> "Waiting for approval"  (animated waiting button; customer can keep browsing)
//   approved -> "Appointment Confirmed" (Continue Order / Explore Designs)
//   rejected -> "Appointment not accepted" (reason + refund note, choose another slot)
// The status changes when the admin decides (see MeasurementContext: setBookingStatus / ADMIN_API_URL).
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import { Calendar as CalendarIcon, Check, Clock, MapPin, X } from 'lucide-react-native';
import { Page } from '../components/layout';
import { APPOINTMENT_FEES } from '../components/AppointmentPayment';
import { useCart } from '../contexts/CartContext';
import { useMeasurement } from '../contexts/MeasurementContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useLocation, useNavigate, useSearchParams } from '../nav/router';
import { C, gld, ink, shadow } from '../theme';
import { Button, Txt } from '../ui';

const TEXT = {
  en: {
    titlePending: 'Waiting for Approval', titleApproved: 'Appointment Confirmed', titleRejected: 'Appointment Not Accepted',
    headingPending: 'Request sent!',
    descPending: "Our team is reviewing your address and time slot. Once it's approved, a representative will visit you at your doorstep to take precise measurements. We'll notify you as soon as there's an update.",
    waiting: 'Waiting for admin approval…',
    headingApproved: 'Your appointment is confirmed!',
    descApproved: 'A representative will visit you at your doorstep to take precise measurements.',
    headingRejected: "We couldn't accept this appointment",
    defaultReason: 'The address is outside the area our representatives can reach.',
    reasonLabel: 'Reason',
    refund: (fee: string) => `Your appointment fee of ₹${fee} will be refunded to your original payment method.`,
    tryAgain: 'Choose Another Slot / Address',
    summary: 'Appointment Summary', date: 'Date', time: 'Time', address: 'Visit Address',
    continueOrder: 'Continue Order', explore: 'Explore Designs', home: 'Back to Home',
    continueHint: (name: string) => `Your design “${name}” is waiting. Continue where you left off.`,
    exploreHint: 'Pick a design to get started while we get ready for your visit.',
    dev: 'Demo only — simulate the admin decision:', devApprove: 'Approve', devReject: 'Reject',
  },
  ta: {
    titlePending: 'ஒப்புதலுக்காக காத்திருக்கிறது', titleApproved: 'சந்திப்பு உறுதிசெய்யப்பட்டது', titleRejected: 'சந்திப்பு ஏற்கப்படவில்லை',
    headingPending: 'கோரிக்கை அனுப்பப்பட்டது!',
    descPending: 'எங்கள் குழு உங்கள் முகவரி மற்றும் நேரத்தை சரிபார்க்கிறது. ஒப்புதல் கிடைத்ததும், துல்லியமான அளவுகளை எடுக்க எங்கள் பிரதிநிதி உங்கள் வீட்டு வாசலுக்கு வருகை தருவார். புதிய தகவல் வந்தவுடன் உங்களுக்குத் தெரிவிப்போம்.',
    waiting: 'நிர்வாகியின் ஒப்புதலுக்காக காத்திருக்கிறது…',
    headingApproved: 'உங்கள் சந்திப்பு உறுதிசெய்யப்பட்டது!',
    descApproved: 'துல்லியமான அளவுகளை எடுக்க எங்கள் பிரதிநிதி உங்கள் வீட்டு வாசலுக்கு வருகை தருவார்.',
    headingRejected: 'இந்த சந்திப்பை ஏற்க இயலவில்லை',
    defaultReason: 'இந்த முகவரி எங்கள் பிரதிநிதிகள் வர இயலும் பகுதிக்கு வெளியே உள்ளது.',
    reasonLabel: 'காரணம்',
    refund: (fee: string) => `உங்கள் சந்திப்புக் கட்டணம் ₹${fee} உங்கள் அசல் செலுத்தும் முறைக்கே திருப்பிச் செலுத்தப்படும்.`,
    tryAgain: 'வேறு நேரம் / முகவரியைத் தேர்ந்தெடுக்கவும்',
    summary: 'சந்திப்பு சுருக்கம்', date: 'தேதி', time: 'நேரம்', address: 'வருகை முகவரி',
    continueOrder: 'ஆர்டரைத் தொடரவும்', explore: 'வடிவமைப்புகளைப் பாருங்கள்', home: 'முகப்புக்குத் திரும்பு',
    continueHint: (name: string) => `உங்கள் வடிவமைப்பு “${name}” காத்திருக்கிறது. விட்ட இடத்திலிருந்து தொடரவும்.`,
    exploreHint: 'நாங்கள் உங்கள் வருகைக்குத் தயாராகும் போது, ஒரு வடிவமைப்பைத் தேர்ந்தெடுக்கவும்.',
    dev: 'டெமோ மட்டும் — நிர்வாகியின் முடிவை சோதிக்க:', devApprove: 'ஒப்புதல்', devReject: 'நிராகரி',
  },
} as const;

function Row({ icon: Icon, label, value }: { icon: typeof Clock; label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 8 }}>
      <Icon size={14} color={C.goldDark} style={{ marginTop: 2 }} />
      <View style={{ flex: 1 }}>
        <Txt style={{ fontSize: 11, color: ink(0.45) }}>{label}</Txt>
        <Txt style={{ fontSize: 13, fontWeight: '600', marginTop: 1 }}>{value}</Txt>
      </View>
    </View>
  );
}

/** Disabled gold button whose fill keeps sweeping across while we wait for the admin. */
function WaitingButton({ label }: { label: string }) {
  const fill = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(fill, { toValue: 1, duration: 2600, easing: Easing.inOut(Easing.ease), useNativeDriver: false }));
    loop.start();
    return () => loop.stop();
  }, [fill]);
  return (
    <View style={[{ height: 54, borderRadius: 16, overflow: 'hidden', backgroundColor: gld(0.18), borderWidth: 1, borderColor: gld(0.55), alignItems: 'center', justifyContent: 'center' }, shadow(4, C.gold, 0.25)]}>
      <Animated.View
        style={{ position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: gld(0.55), width: fill.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }}
      />
      <Txt style={{ fontSize: 14.5, fontWeight: '600', color: C.royalDark }}>{label}</Txt>
    </View>
  );
}

export default function AppointmentConfirmed() {
  const navigate = useNavigate();
  const location = useLocation();
  const { language } = useLanguage();
  const s = TEXT[language] ?? TEXT.en;
  const { bookings, setBookingStatus } = useMeasurement();
  const { selectedDesign } = useCart();

  const [query] = useSearchParams();
  // booking id comes from the navigation state (just booked) or from the notification link (?id=…)
  const id = (location.state as { id?: string } | undefined)?.id ?? query.get('id') ?? undefined;
  const booking = bookings.find((b) => b.id === id) ?? bookings.find((b) => b.mode !== 'video') ?? bookings[0] ?? null;
  const status = booking?.status ?? 'approved';
  const hasDesign = !!selectedDesign;

  const goOn = () => navigate(hasDesign ? '/order-review' : '/designs', { replace: true });
  const goHome = () => navigate('/home', { reset: true });
  const fee = APPOINTMENT_FEES.inPerson.toLocaleString('en-IN');

  const icon =
    status === 'pending' ? <Clock size={28} color={C.goldDark} /> : status === 'approved' ? <Check size={28} color={C.goldDark} /> : <X size={28} color={C.blush} />;
  const title = status === 'pending' ? s.titlePending : status === 'approved' ? s.titleApproved : s.titleRejected;
  const heading = status === 'pending' ? s.headingPending : status === 'approved' ? s.headingApproved : s.headingRejected;
  const desc = status === 'pending' ? s.descPending : status === 'approved' ? s.descApproved : '';

  const bottom =
    status === 'pending' ? (
      <View style={{ gap: 10 }}>
        <WaitingButton label={s.waiting} />
        <Button variant="outline" fullWidth onPress={goOn}>{hasDesign ? s.continueOrder : s.explore}</Button>
        <Button variant="outline" fullWidth onPress={goHome}>{s.home}</Button>
      </View>
    ) : status === 'approved' ? (
      <View style={{ gap: 10 }}>
        <Button fullWidth onPress={goOn}>{hasDesign ? s.continueOrder : s.explore}</Button>
        <Button variant="outline" fullWidth onPress={goHome}>{s.home}</Button>
      </View>
    ) : (
      <View style={{ gap: 10 }}>
        <Button fullWidth onPress={() => navigate('/book-measurement', { replace: true })}>{s.tryAgain}</Button>
        <Button variant="outline" fullWidth onPress={goHome}>{s.home}</Button>
      </View>
    );

  return (
    <Page title={title} contentStyle={{ paddingHorizontal: 20, paddingTop: 36, paddingBottom: 24, alignItems: 'center' }} bottom={bottom}>
      <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: status === 'rejected' ? 'rgba(184,87,122,0.12)' : gld(0.15), alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
        {icon}
      </View>
      <Txt display style={{ fontSize: 20, fontWeight: '600', textAlign: 'center' }}>{heading}</Txt>
      {desc ? <Txt style={{ fontSize: 14, color: ink(0.55), marginTop: 8, textAlign: 'center', maxWidth: 320, lineHeight: 20 }}>{desc}</Txt> : null}

      {status === 'rejected' && (
        <View style={{ marginTop: 16, maxWidth: 320, gap: 8 }}>
          <Txt style={{ fontSize: 13, color: ink(0.6), textAlign: 'center', lineHeight: 19 }}>
            <Txt style={{ fontSize: 13, fontWeight: '600', color: C.blush }}>{s.reasonLabel}: </Txt>
            {booking?.rejectionReason || s.defaultReason}
          </Txt>
          <Txt style={{ fontSize: 12.5, color: ink(0.5), textAlign: 'center', lineHeight: 18 }}>{s.refund(fee)}</Txt>
        </View>
      )}

      {booking && (
        <View style={[{ borderRadius: 16, backgroundColor: '#fff', borderWidth: 1, borderColor: gld(0.25), paddingHorizontal: 20, paddingVertical: 14, width: '100%', marginTop: 28 }, shadow(3, C.royal, 0.06)]}>
          <Txt style={{ fontSize: 10, fontWeight: '600', color: C.goldDark, textTransform: 'uppercase', letterSpacing: 1.2, marginBottom: 2 }}>{s.summary}</Txt>
          <Row icon={CalendarIcon} label={s.date} value={booking.date} />
          <Row icon={Clock} label={s.time} value={booking.timeSlot} />
          {booking.address ? <Row icon={MapPin} label={s.address} value={booking.address} /> : null}
        </View>
      )}

      {status !== 'rejected' && (
        <Txt style={{ fontSize: 12, color: ink(0.5), marginTop: 20, textAlign: 'center', maxWidth: 300, lineHeight: 18 }}>
          {hasDesign ? s.continueHint(selectedDesign!.name) : s.exploreHint}
        </Txt>
      )}

      {/* Demo helper (development builds only): pretend to be the admin panel. Remove once the admin API is connected. */}
      {__DEV__ && booking && status === 'pending' && (
        <View style={{ marginTop: 28, width: '100%', gap: 8, padding: 12, borderRadius: 12, borderWidth: 1, borderStyle: 'dashed', borderColor: ink(0.25) }}>
          <Txt style={{ fontSize: 11, color: ink(0.5) }}>{s.dev}</Txt>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}><Button variant="outline" fullWidth onPress={() => setBookingStatus(booking.id, 'approved')}>{s.devApprove}</Button></View>
            <View style={{ flex: 1 }}><Button variant="outline" fullWidth onPress={() => setBookingStatus(booking.id, 'rejected', s.defaultReason)}>{s.devReject}</Button></View>
          </View>
        </View>
      )}
    </Page>
  );
}