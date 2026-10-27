// LOCATION: src/pages/HelpSupport.tsx   (NEW file)
import React from 'react';
import { ChevronRight, Mail, Phone, Store } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { Page } from '../components/layout';
import { useLanguage } from '../contexts/LanguageContext';
import { CONTACT, callUs, emailUs } from '../data/contact';
import { C, gld, ink, roy, shadow } from '../theme';
import { Card, Txt } from '../ui';

const TEXT = {
  en: { title: 'Help & Support', heading: 'We are here to help', sub: 'Questions about your order, payment or appointment? Reach us any time.', call: 'Call us', mail: 'Email us', visit: 'Visit our studio' },
  ta: { title: 'உதவி & ஆதரவு', heading: 'உங்களுக்கு உதவ நாங்கள் இருக்கிறோம்', sub: 'ஆர்டர், கட்டணம் அல்லது அப்பாயின்ட்மென்ட் பற்றிய கேள்விகளா? எப்போது வேண்டுமானாலும் தொடர்பு கொள்ளுங்கள்.', call: 'அழைக்க', mail: 'மின்னஞ்சல் அனுப்ப', visit: 'எங்கள் ஸ்டூடியோவிற்கு வாருங்கள்' },
} as const;

function ContactRow({ icon: Icon, label, value, onPress }: { icon: typeof Phone; label: string; value: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12 }}>
      <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: gld(0.15), alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={19} color={C.goldDark} strokeWidth={1.7} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt style={{ fontSize: 11, color: ink(0.5) }}>{label}</Txt>
        <Txt numberOfLines={1} style={{ fontSize: 15, fontWeight: '600', color: C.royal, marginTop: 2 }}>{value}</Txt>
      </View>
      <ChevronRight size={16} color={roy(0.3)} />
    </Pressable>
  );
}

export default function HelpSupport() {
  const { language, t } = useLanguage();
  const s = TEXT[language] ?? TEXT.en;

  return (
    <Page title={s.title} contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32 }}>
      <Txt display style={{ fontSize: 19, fontWeight: '600' }}>{s.heading}</Txt>
      <Txt style={{ fontSize: 13, color: ink(0.55), marginTop: 6, lineHeight: 19 }}>{s.sub}</Txt>

      <Card style={{ marginTop: 22, paddingVertical: 6 }}>
        <ContactRow icon={Phone} label={s.call} value={CONTACT.phoneDisplay} onPress={callUs} />
        <View style={{ height: 1, backgroundColor: roy(0.08) }} />
        <ContactRow icon={Mail} label={s.mail} value={CONTACT.email} onPress={emailUs} />
      </Card>

      <View style={[{ flexDirection: 'row', gap: 12, marginTop: 18, borderRadius: 16, borderWidth: 1, borderColor: gld(0.3), backgroundColor: '#fff', padding: 16 }, shadow(2, C.royal, 0.05)]}>
        <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: roy(0.08), alignItems: 'center', justifyContent: 'center' }}>
          <Store size={16} color={C.royal} strokeWidth={1.6} />
        </View>
        <View style={{ flex: 1 }}>
          <Txt style={{ fontSize: 11, color: ink(0.5) }}>{s.visit}</Txt>
          <Txt style={{ fontSize: 13, fontWeight: '700', color: C.royal, marginTop: 2 }}>{t('drawerStudioName')}</Txt>
          <Txt style={{ fontSize: 12, color: roy(0.7), marginTop: 2, lineHeight: 17 }}>
            {t('drawerStudioAddressLine1')}{'\n'}{t('drawerStudioAddressLine2')}
          </Txt>
        </View>
      </View>
    </Page>
  );
}