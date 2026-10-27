// LOCATION: src/components/RepFeedbackWidgets.tsx   (REPLACE the existing file)
import React from 'react';
import { ChevronRight, MessageSquare, Star } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import type { Order } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { useNavigate } from '../nav/router';
import { C, gld, ink, roy } from '../theme';
import { Card, Txt } from '../ui';

const TEXT = {
  en: {
    title: 'Rate Your Representative', heading: 'How was your doorstep visit?',
    sub: 'Your feedback helps us keep our service great.',
    overall: 'Overall experience', behaviour: 'Behaviour', measurement: 'Measurement experience', designHelp: 'Design / material assistance',
    liked: 'What did you like? (optional)', likedPh: 'Tell us what went well…',
    optional: 'Optional — rate only what you like',
    submit: 'Submit Feedback', pickRating: 'Please give an overall star rating',
    thanks: 'Thank you!', thanksDesc: 'Your feedback has been shared with our team.',
    rateNow: 'Rate now', rated: 'You rated', visitBy: 'Visit by', rep: 'Representative',
    back: 'Back', notFound: 'This appointment could not be found.',
    word: ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'],
  },
  ta: {
    title: 'பிரதிநிதியை மதிப்பிடுங்கள்', heading: 'உங்கள் வீட்டு வருகை எப்படி இருந்தது?',
    sub: 'உங்கள் கருத்து எங்கள் சேவையை மேம்படுத்த உதவும்.',
    overall: 'ஒட்டுமொத்த அனுபவம்', behaviour: 'நடத்தை', measurement: 'அளவீட்டு அனுபவம்', designHelp: 'டிசைன் / துணி உதவி',
    liked: 'உங்களுக்கு எது பிடித்தது? (விருப்பம்)', likedPh: 'எது நன்றாக இருந்தது என்று சொல்லுங்கள்…',
    optional: 'விருப்பத்தேர்வு — பிடித்ததை மட்டும் மதிப்பிடுங்கள்',
    submit: 'கருத்தை சமர்ப்பிக்கவும்', pickRating: 'ஒட்டுமொத்த நட்சத்திர மதிப்பீட்டை அளிக்கவும்',
    thanks: 'நன்றி!', thanksDesc: 'உங்கள் கருத்து எங்கள் குழுவுடன் பகிரப்பட்டது.',
    rateNow: 'மதிப்பிடுங்கள்', rated: 'உங்கள் மதிப்பீடு', visitBy: 'வருகை', rep: 'பிரதிநிதி',
    back: 'பின்', notFound: 'இந்த சந்திப்பு கிடைக்கவில்லை.',
    word: ['', 'மோசம்', 'சுமார்', 'நல்லது', 'மிக நல்லது', 'அருமை'],
  },
} as const;

export function useRepFeedbackText() {
  const { language } = useLanguage();
  return TEXT[language] ?? TEXT.en;
}

/** Tappable 1-5 stars. Pass `readOnly` to just display a rating. */
export function StarRating({ value, onChange, size = 30, readOnly }: { value: number; onChange?: (n: number) => void; size?: number; readOnly?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {[1, 2, 3, 4, 5].map((n) => {
        const on = n <= value;
        return (
          <Pressable key={n} disabled={readOnly} onPress={() => onChange?.(n)} hitSlop={6} accessibilityRole="button" accessibilityLabel={`${n} star`}>
            <Star size={size} color={on ? C.gold : ink(0.25)} fill={on ? C.gold : 'transparent'} />
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * Compact optional rating row (label on the left, stars on the right).
 * Tapping the star that is already selected clears it, so the customer can always un-answer a row.
 */
export function RatingRow({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8 }}>
      <Txt style={{ fontSize: 13, color: ink(0.7), flex: 1, paddingRight: 8 }}>{label}</Txt>
      <StarRating value={value} onChange={(n) => onChange(n === value ? 0 : n)} size={22} />
    </View>
  );
}

/** Thin divider used between RatingRows. */
export function RowDivider() {
  return <View style={{ height: 1, backgroundColor: roy(0.06) }} />;
}

/**
 * Small card for an order placed by a representative: "Rate now" until the customer
 * has given feedback, then it shows the stars they gave. Renders nothing for normal app orders.
 */
export function RepFeedbackPrompt({ order, style }: { order?: Order | null; style?: object }) {
  const navigate = useNavigate();
  const s = useRepFeedbackText();
  if (!order || order.source !== 'representative') return null;
  const done = !!order.repFeedback;
  return (
    <Card
      onPress={done ? undefined : () => navigate(`/rep-feedback/${order.id}`)}
      style={[{ flexDirection: 'row', alignItems: 'center', gap: 12 }, style as any]}
    >
      <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: gld(0.15), alignItems: 'center', justifyContent: 'center' }}>
        <MessageSquare size={16} color={C.goldDark} />
      </View>
      <View style={{ flex: 1 }}>
        <Txt style={{ fontSize: 14, fontWeight: '600' }}>{done ? s.rated : s.title}</Txt>
        {done ? (
          <View style={{ marginTop: 4 }}><StarRating value={order.repFeedback!.rating} size={14} readOnly /></View>
        ) : (
          <Txt style={{ fontSize: 11, color: ink(0.5) }}>{order.repName ? `${s.visitBy} ${order.repName}` : s.sub}</Txt>
        )}
      </View>
      {!done && (
        <>
          <Txt style={{ fontSize: 12, fontWeight: '600', color: C.goldDark }}>{s.rateNow}</Txt>
          <ChevronRight size={16} color={C.goldDark} />
        </>
      )}
    </Card>
  );
}