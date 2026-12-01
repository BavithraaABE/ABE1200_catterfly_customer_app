// LOCATION: src/components/AppointmentsSheet.tsx   (REPLACE the existing file)
// CHANGE: video-call rows show the support ticket ID and open that ticket's status screen.
// Header button + bottom sheet that lists the customer's measurement appointments:
// Upcoming / pending (doorstep visit or video call) and Previous (completed, past or rejected).
import React, { useMemo, useState } from 'react';
import { CalendarClock, ChevronRight, Home as HomeIcon, Video, X } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { useLanguage } from '../contexts/LanguageContext';
import { useMeasurement, type Booking } from '../contexts/MeasurementContext';
import { useNavigate } from '../nav/router';
import { C, gld, ink } from '../theme';
import { Button, Sheet, Txt } from '../ui';

const TEXT = {
  en: {
    title: 'My Appointments', upcoming: 'Upcoming & pending', previous: 'Previous',
    none: 'No upcoming appointments', nonePrev: 'No previous appointments',
    doorstep: 'Doorstep measurement', video: 'Video call measurement',
    pending: 'Awaiting approval', approved: 'Confirmed', rejected: 'Not accepted', completed: 'Completed',
    bookVisit: 'Book measurement', bookVideo: 'Video call', open: 'Appointments',
  },
  ta: {
    title: 'எனது சந்திப்புகள்', upcoming: 'வரவிருக்கும் / நிலுவையில்', previous: 'முந்தைய',
    none: 'வரவிருக்கும் சந்திப்புகள் இல்லை', nonePrev: 'முந்தைய சந்திப்புகள் இல்லை',
    doorstep: 'வீட்டு அளவீடு', video: 'வீடியோ கால் அளவீடு',
    pending: 'ஒப்புதலுக்காக காத்திருக்கிறது', approved: 'உறுதிசெய்யப்பட்டது', rejected: 'ஏற்கப்படவில்லை', completed: 'முடிந்தது',
    bookVisit: 'அளவீடு பதிவு', bookVideo: 'வீடியோ கால்', open: 'சந்திப்புகள்',
  },
} as const;

/** Bookings store the date as a display string ("May 13, 2026"); parse it, and fall back to "upcoming" if unreadable. */
function isPast(b: Booking) {
  const t = Date.parse(b.date);
  if (Number.isNaN(t)) return false;
  const startOfToday = new Date(); startOfToday.setHours(0, 0, 0, 0);
  return t < startOfToday.getTime();
}

/** Put this in the Page header `right` slot. Shows a badge with the number of upcoming appointments. */
export function AppointmentsButton({ onPress, count }: { onPress: () => void; count: number }) {
  return (
    <Pressable onPress={onPress} hitSlop={8} accessibilityRole="button" accessibilityLabel="Appointments" style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: gld(0.15), alignItems: 'center', justifyContent: 'center' }}>
      <CalendarClock size={18} color={C.goldDark} />
      {count > 0 && (
        <View style={{ position: 'absolute', top: -3, right: -3, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: C.royal, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 }}>
          <Txt style={{ fontSize: 9, fontWeight: '700', color: C.goldLight }}>{count}</Txt>
        </View>
      )}
    </Pressable>
  );
}

export function useAppointmentGroups() {
  const { bookings } = useMeasurement();
  return useMemo(() => {
    const upcoming = bookings.filter((b) => b.status !== 'rejected' && !isPast(b));
    const previous = bookings.filter((b) => !upcoming.includes(b));
    return { upcoming, previous };
  }, [bookings]);
}

function Row({ b, onPress }: { b: Booking; onPress: () => void }) {
  const { language } = useLanguage();
  const s = TEXT[language as 'en' | 'ta'] ?? TEXT.en;
  const video = b.mode === 'video';
  const past = b.status !== 'rejected' && isPast(b);
  const label = b.status === 'rejected' ? s.rejected : past ? s.completed : b.status === 'pending' ? s.pending : s.approved;
  const color = b.status === 'rejected' ? '#ef4444' : past ? ink(0.45) : b.status === 'pending' ? C.goldDark : '#16a34a';
  const Icon = video ? Video : HomeIcon;
  return (
    <Pressable onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: gld(0.12) }}>
      <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: gld(0.15), alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={16} color={C.goldDark} />
      </View>
      <View style={{ flex: 1 }}>
        <Txt style={{ fontSize: 14, fontWeight: '600' }}>{video ? s.video : s.doorstep}</Txt>
        <Txt style={{ fontSize: 11, color: ink(0.5), marginTop: 1 }}>{b.ticketId ? `${b.ticketId} · ` : ''}{b.date} · {b.timeSlot}</Txt>
      </View>
      <Txt style={{ fontSize: 11, fontWeight: '600', color }}>{label}</Txt>
      <ChevronRight size={14} color={ink(0.3)} />
    </Pressable>
  );
}

export function AppointmentsSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const s = TEXT[language as 'en' | 'ta'] ?? TEXT.en;
  const { upcoming, previous } = useAppointmentGroups();

  const open = (b: Booking) => {
    onClose();
    if (b.mode === 'video') navigate('/video-call-measurement', { state: { id: b.id } });
    else navigate('/appointment-confirmed', { state: { id: b.id } });
  };
  const go = (path: string) => { onClose(); navigate(path); };

  const heading = (text: string) => (
    <Txt style={{ fontSize: 11, fontWeight: '600', color: ink(0.55), textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 18, marginBottom: 2 }}>{text}</Txt>
  );

  return (
    <Sheet visible={visible} onClose={onClose}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Txt display style={{ fontSize: 17, fontWeight: '600', flex: 1 }}>{s.title}</Txt>
        <Pressable onPress={onClose} style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(59,10,69,0.05)', alignItems: 'center', justifyContent: 'center' }}>
          <X size={14} color={ink(0.5)} />
        </Pressable>
      </View>

      {heading(s.upcoming)}
      {upcoming.length ? upcoming.map((b) => <Row key={b.id} b={b} onPress={() => open(b)} />) : <Txt style={{ fontSize: 13, color: ink(0.4), paddingVertical: 12 }}>{s.none}</Txt>}

      {heading(s.previous)}
      {previous.length ? previous.map((b) => <Row key={b.id} b={b} onPress={() => open(b)} />) : <Txt style={{ fontSize: 13, color: ink(0.4), paddingVertical: 12 }}>{s.nonePrev}</Txt>}

      <View style={{ flexDirection: 'row', gap: 10, marginTop: 20 }}>
        <Button variant="outline" style={{ flex: 1 }} onPress={() => go('/book-measurement')}>{s.bookVisit}</Button>
        <Button variant="outline" style={{ flex: 1 }} onPress={() => go('/video-call-measurement')}>{s.bookVideo}</Button>
      </View>
    </Sheet>
  );
}