// LOCATION: src/components/AppointmentPayment.tsx   (REPLACE the existing file)
import React, { useState } from 'react';
import { ChevronDown, CreditCard, Landmark, Lock, Smartphone, Wallet } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { usePayment, type PaymentMethod } from '../contexts/PaymentContext';
import { useLanguage } from '../contexts/LanguageContext';
import { C, gld, ink, roy, shadow } from '../theme';
import { Txt } from '../ui';

/** >>> CHANGE THE APPOINTMENT FEES HERE (in rupees) <<< */
export const APPOINTMENT_FEES = {
  inPerson: 199, // Book Measurement Appointment (doorstep)
  video: 99,     // Virtual Fit Check (video call)
} as const;

const METHODS: { key: PaymentMethod; icon: typeof Smartphone; en: string; ta: string }[] = [
  { key: 'UPI', icon: Smartphone, en: 'UPI (GPay, PhonePe, Paytm)', ta: 'UPI (GPay, PhonePe, Paytm)' },
  { key: 'Credit / Debit Card', icon: CreditCard, en: 'Credit / Debit Card', ta: 'கிரெடிட் / டெபிட் கார்டு' },
  { key: 'Net Banking', icon: Landmark, en: 'Net Banking', ta: 'நெட் பேங்கிங்' },
  { key: 'Wallets', icon: Wallet, en: 'Wallets', ta: 'வாலெட்கள்' },
];

const TEXT = {
  en: {
    fee: 'Appointment fee', payWith: 'Pay with', change: 'Change',
    note: 'Your slot is confirmed as soon as the payment is done.',
    noteApproval: "Your appointment is confirmed once our team approves your address. If we can't accept it, your fee is refunded.",
    bookPay: 'Request Appointment & Pay', bookPayVideo: 'Book Video Call & Pay Now',
    processing: 'Processing…', feePaid: 'Fee paid',
  },
  ta: {
    fee: 'சந்திப்புக் கட்டணம்', payWith: 'செலுத்தும் முறை', change: 'மாற்று',
    note: 'கட்டணம் செலுத்தியவுடன் உங்கள் நேரம் உறுதி செய்யப்படும்.',
    noteApproval: 'எங்கள் குழு உங்கள் முகவரியை ஒப்புக்கொண்டதும் சந்திப்பு உறுதியாகும். ஏற்க இயலாவிட்டால் உங்கள் கட்டணம் திருப்பிச் செலுத்தப்படும்.',
    bookPay: 'சந்திப்பு கோரிக்கை அனுப்பி செலுத்தவும்', bookPayVideo: 'வீடியோ கால் பதிவு செய்து செலுத்தவும்',
    processing: 'செயலாக்கம்…', feePaid: 'கட்டணம் செலுத்தப்பட்டது',
  },
} as const;

/** Text helper for the pages (button labels etc.) */
export function useAppointmentText() {
  const { language } = useLanguage();
  return TEXT[language] ?? TEXT.en;
}

/** Fee + pre-selected payment method. Drop it anywhere above the confirm button. */
export function AppointmentFeeCard({ fee, needsApproval = false }: { fee: number; needsApproval?: boolean }) {
  const { language } = useLanguage();
  const s = TEXT[language] ?? TEXT.en;
  const { method, setMethod } = usePayment();
  const [open, setOpen] = useState(false);
  const current = METHODS.find((m) => m.key === method) ?? METHODS[0];
  const CurrentIcon = current.icon;

  return (
    <View style={[{ marginTop: 28, borderRadius: 16, backgroundColor: '#fff', borderWidth: 1, borderColor: gld(0.4), padding: 16 }, shadow(3, C.royal, 0.08)]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Txt style={{ fontSize: 13, color: ink(0.6) }}>{s.fee}</Txt>
        <Txt display style={{ fontSize: 22, fontWeight: '700', color: C.royal }}>₹{fee.toLocaleString('en-IN')}</Txt>
      </View>

      <View style={{ height: 1, backgroundColor: roy(0.08), marginVertical: 12 }} />

      <Txt style={{ fontSize: 11, color: ink(0.5), marginBottom: 6 }}>{s.payWith}</Txt>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 12, borderWidth: 1, borderColor: C.gold, backgroundColor: gld(0.1), paddingHorizontal: 14, paddingVertical: 12 }}
      >
        <CurrentIcon size={16} color={C.royal} />
        <Txt style={{ fontSize: 13, flex: 1 }}>{language === 'ta' ? current.ta : current.en}</Txt>
        <Txt style={{ fontSize: 11, color: C.goldDark, fontWeight: '600' }}>{s.change}</Txt>
        <ChevronDown size={14} color={C.goldDark} style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }} />
      </Pressable>
      {open && (
        <View style={{ gap: 8, marginTop: 8 }}>
          {METHODS.filter((m) => m.key !== method).map(({ key, icon: Icon, en, ta }) => (
            <Pressable
              key={key}
              onPress={() => { setMethod(key); setOpen(false); }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 12, borderWidth: 1, borderColor: roy(0.1), backgroundColor: '#fff', paddingHorizontal: 14, paddingVertical: 12 }}
            >
              <Icon size={16} color={C.royal} />
              <Txt style={{ fontSize: 13, flex: 1 }}>{language === 'ta' ? ta : en}</Txt>
            </Pressable>
          ))}
        </View>
      )}

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 }}>
        <Lock size={11} color={ink(0.4)} />
        <Txt style={{ fontSize: 11, color: ink(0.45), flex: 1 }}>{needsApproval ? s.noteApproval : s.note}</Txt>
      </View>
    </View>
  );
}