// LOCATION: src/components/RepresentativeUnavailable.tsx   (NEW file)
// The message shown (Case B) when the delivery PIN is not serviceable / has no Representative NDA.
import React from 'react';
import { View } from 'react-native';
import { MapPin } from 'lucide-react-native';
import { useLanguage } from '../contexts/LanguageContext';
import { C, gld, ink } from '../theme';
import { Txt } from '../ui';

export const REPRESENTATIVE_UNAVAILABLE_EN =
  'CATTERFLY Representative service is currently unavailable in your location. You can continue using Self Measurement or request Video Call Assistance.';
const REPRESENTATIVE_UNAVAILABLE_TA =
  'உங்கள் இடத்தில் CATTERFLY பிரதிநிதி சேவை தற்போது கிடைக்கவில்லை. நீங்கள் சுய அளவீட்டைத் தொடரலாம் அல்லது வீடியோ கால் உதவியைக் கோரலாம்.';

export function RepresentativeUnavailable() {
  const { language } = useLanguage();
  return (
    <View style={{ flexDirection: 'row', gap: 10, padding: 14, borderRadius: 14, backgroundColor: '#fff7f3', borderWidth: 1, borderColor: gld(0.6) }}>
      <MapPin size={18} color={C.blush} style={{ marginTop: 1 }} />
      <Txt style={{ flex: 1, fontSize: 12.5, lineHeight: 19, color: ink(0.75) }}>
        {language === 'ta' ? REPRESENTATIVE_UNAVAILABLE_TA : REPRESENTATIVE_UNAVAILABLE_EN}
      </Txt>
    </View>
  );
}