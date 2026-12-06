// LOCATION: src/pages/PrivacySettings.tsx   (REPLACE the existing file)
// CHANGE (Privacy Centre): a Privacy Centre card at the top; "Delete account" now opens the account deletion request screen (it used to link back to Settings).
import React, { useState } from 'react';
import { Download, Eye, Lock, Mail, Ruler, Share2, ShieldCheck, Sparkles, Trash2 } from 'lucide-react-native';
import { Linking, Pressable, Share, View } from 'react-native';
import { Page } from '../components/layout';
import { useLanguage } from '../contexts/LanguageContext';
import { useUser } from '../contexts/UserContext';
import { useMeasurement } from '../contexts/MeasurementContext';
import { useOrders } from '../contexts/OrderContext';
import { buildMyDataText } from '../lib/exportMyData';
import { useNavigate } from '../nav/router';
import { C, gld, ink } from '../theme';
import { Card, Toggle, Txt } from '../ui';

const TEXT = {
  en: { share: 'Share / Save', email: 'Email to me', note: 'Includes your profile, addresses, measurements, appointments and orders.', fail: 'Could not open it. Please try again.' },
  ta: { share: 'பகிர் / சேமி', email: 'எனக்கு மின்னஞ்சல்', note: 'உங்கள் சுயவிவரம், முகவரிகள், அளவீடுகள், அப்பாயின்ட்மென்ட்கள் மற்றும் ஆர்டர்கள் அடங்கும்.', fail: 'திறக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.' },
} as const;

function ToggleRow({ icon: Icon, label, description, checked, onChange }: { icon: any; label: string; description: string; checked: boolean; onChange: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 13 }}>
      <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: gld(0.12), alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={15} color={C.goldDark} strokeWidth={1.5} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt style={{ fontSize: 14, fontWeight: '500' }}>{label}</Txt>
        <Txt style={{ fontSize: 12, color: ink(0.45), marginTop: 2 }}>{description}</Txt>
      </View>
      <Toggle checked={checked} onChange={onChange} label={label} />
    </View>
  );
}

export default function PrivacySettings() {
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const s = TEXT[language] ?? TEXT.en;
  const { user, addresses } = useUser();
  const { savedMeasurements, bookings } = useMeasurement();
  const { orders } = useOrders();
  const [profileVisible, setProfileVisible] = useState(true);
  const [dataSharing, setDataSharing] = useState(true);
  const [marketingComms, setMarketingComms] = useState(false);
  const [measurementVisible, setMeasurementVisible] = useState(true);
  const [error, setError] = useState('');

  const myData = () =>
    buildMyDataText({ user, addresses, measurements: savedMeasurements, bookings, orders });

  // Opens the phone's share sheet: save to Drive / Notes, send by Gmail / WhatsApp, copy, etc.
  const shareData = async () => {
    setError('');
    try {
      await Share.share({ title: 'My Catterfly Data', message: myData() });
    } catch {
      setError(s.fail);
    }
  };

  // Opens the mail app with the data already written in the email, addressed to the customer.
  const emailData = async () => {
    setError('');
    try {
      const url = `mailto:${user.email ?? ''}?subject=${encodeURIComponent('My Catterfly Data')}&body=${encodeURIComponent(myData())}`;
      await Linking.openURL(url);
    } catch {
      setError(s.fail);
    }
  };

  const ActionButton = ({ icon: Icon, label, onPress }: { icon: any; label: string; onPress: () => void }) => (
    <Pressable
      onPress={onPress}
      style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 999, borderWidth: 1, borderColor: C.gold, backgroundColor: gld(0.1), paddingVertical: 12 }}
    >
      <Icon size={15} color={C.goldDark} />
      <Txt style={{ fontSize: 13, fontWeight: '600', color: C.goldDark }}>{label}</Txt>
    </Pressable>
  );

  return (
    <Page title={t('privacySettings')} contentStyle={{ paddingHorizontal: 20, paddingTop: 6, paddingBottom: 40 }}>
      <Txt style={{ fontSize: 12, color: ink(0.5), lineHeight: 18, marginBottom: 20 }}>{t('privacySettingsSubtitle')}</Txt>

      <Card style={{ padding: 6, marginBottom: 14 }}>
        <Pressable onPress={() => navigate('/privacy-centre')} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 14 }}>
          <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: gld(0.12), alignItems: 'center', justifyContent: 'center' }}>
            <Lock size={15} color={C.goldDark} strokeWidth={1.5} />
          </View>
          <View style={{ flex: 1 }}>
            <Txt style={{ fontSize: 14, fontWeight: '600' }}>Privacy Centre</Txt>
            <Txt style={{ fontSize: 12, color: ink(0.45), marginTop: 2 }}>Consent choices, data requests, complaints and history</Txt>
          </View>
        </Pressable>
      </Card>

      <Card style={{ padding: 6 }}>
        <ToggleRow icon={Eye} label={t('profileVisibility')} description={t('profileVisibilityDesc')} checked={profileVisible} onChange={() => setProfileVisible((v) => !v)} />
        <ToggleRow icon={Ruler} label={t('measurementDataVisibility')} description={t('measurementDataVisibilityDesc')} checked={measurementVisible} onChange={() => setMeasurementVisible((v) => !v)} />
        <ToggleRow icon={Sparkles} label={t('dataSharing')} description={t('dataSharingDesc')} checked={dataSharing} onChange={() => setDataSharing((v) => !v)} />
        <ToggleRow icon={ShieldCheck} label={t('marketingCommunication')} description={t('marketingCommunicationDesc')} checked={marketingComms} onChange={() => setMarketingComms((v) => !v)} />
      </Card>

      {/* CHANGED: Download My Data now really works (share/save or email) */}
      <Card style={{ padding: 6, marginTop: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingTop: 14, paddingBottom: 12 }}>
          <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: gld(0.12), alignItems: 'center', justifyContent: 'center' }}>
            <Download size={15} color={C.goldDark} strokeWidth={1.5} />
          </View>
          <View style={{ flex: 1 }}>
            <Txt style={{ fontSize: 14, fontWeight: '500' }}>{t('downloadMyData')}</Txt>
            <Txt style={{ fontSize: 12, color: ink(0.45), marginTop: 2 }}>{t('downloadMyDataDesc')}</Txt>
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 12, paddingBottom: 10 }}>
          <ActionButton icon={Share2} label={s.share} onPress={shareData} />
          <ActionButton icon={Mail} label={s.email} onPress={emailData} />
        </View>
        <Txt style={{ fontSize: 11, color: ink(0.4), paddingHorizontal: 14, paddingBottom: 10, lineHeight: 16 }}>{s.note}</Txt>
        {error ? <Txt style={{ fontSize: 12, color: C.red, paddingHorizontal: 14, paddingBottom: 10 }}>{error}</Txt> : null}
      </Card>

      <Card style={{ padding: 6, marginTop: 14 }}>
        <Pressable onPress={() => navigate('/privacy-centre/delete-account')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 14 }}>
          <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(184,87,122,0.12)', alignItems: 'center', justifyContent: 'center' }}>
            <Trash2 size={15} color={C.blush} strokeWidth={1.5} />
          </View>
          <Txt style={{ flex: 1, fontSize: 14, fontWeight: '500', color: C.blush }}>{t('deleteAccount')}</Txt>
        </Pressable>
      </Card>

      <Txt style={{ textAlign: 'center', fontSize: 11, color: ink(0.35), paddingHorizontal: 16, lineHeight: 17, marginTop: 20 }}>
        {t('privacyPolicyPrompt')} <Txt style={{ fontSize: 11, color: C.goldDark, fontWeight: '600', textDecorationLine: 'underline' }}>{t('loginPrivacyPolicy')}</Txt>
      </Txt>
    </Page>
  );
}