// LOCATION: src/pages/Serviceability.tsx   (REPLACE the existing file)
import React from 'react';
import { CheckCircle2, MapPin, XCircle } from 'lucide-react-native';
import { View } from 'react-native';
import { Page } from '../components/layout';
import { useServiceability } from '../contexts/ServiceabilityContext';
import { useCart } from '../contexts/CartContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useNavigate } from '../nav/router';
import { C, ink } from '../theme';
import { Button, Field, Silk, Txt } from '../ui';

export default function Serviceability() {
  const navigate = useNavigate();
  const { pincode, checkPincode, status, serviceAreas } = useServiceability();
  const { selectedDesign } = useCart();
  const { t, language } = useLanguage();
  // built from the admin service areas, so nothing here needs editing when new districts are added
  const places = Array.from(new Set(serviceAreas.filter((a) => a.active).map((a) => (language === 'ta' && a.cityTa ? a.cityTa : a.city)))).join(', ');
  const subheading = !places ? t('serviceabilitySubheading') : language === 'ta' ? `நாங்கள் தற்போது ${places} பகுதியில் சேவை செய்கிறோம்` : `We currently serve ${places}`;

  return (
    <Page title={t('serviceabilityTitle')} contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32 }}>
      {selectedDesign && <Txt style={{ fontSize: 12, color: ink(0.5), marginBottom: 16 }}>{t('serviceabilityOrdering')} {selectedDesign.name}</Txt>}
      <Silk style={{ borderRadius: 20, paddingVertical: 24, paddingHorizontal: 20, alignItems: 'center' }}>
        <MapPin size={26} color={C.goldLight} />
        <Txt display style={{ color: '#fdf6ec', fontSize: 17, marginTop: 8 }}>{t('serviceabilityHeading')}</Txt>
        <Txt style={{ color: 'rgba(253,246,236,0.6)', fontSize: 12, marginTop: 4 }}>{subheading}</Txt>
      </Silk>

      <View style={{ marginTop: 24 }}>
        <Txt style={{ fontSize: 12, color: ink(0.5), marginBottom: 6 }}>{t('serviceabilityPincodeLabel')}</Txt>
        <Field
          value={pincode}
          onChangeText={(v) => checkPincode(v.replace(/\D/g, '').slice(0, 6))}
          placeholder={t('serviceabilityPincodePlaceholder')}
          keyboardType="number-pad"
          maxLength={6}
        />
      </View>

      {status === 'checking' && <Txt style={{ fontSize: 12, color: ink(0.4), marginTop: 12 }}>{t('serviceabilityChecking')}</Txt>}
      {status === 'serviceable' && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 }}>
          <CheckCircle2 size={16} color={C.emerald} />
          <Txt style={{ fontSize: 14, color: C.emerald }}>{t('serviceabilityServiceable')}</Txt>
        </View>
      )}
      {status === 'unserviceable' && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 }}>
          <XCircle size={16} color={C.blush} />
          <Txt style={{ fontSize: 14, color: C.blush }}>{t('serviceabilityUnserviceable')}</Txt>
        </View>
      )}

      <Button fullWidth style={{ marginTop: 32 }} disabled={status !== 'serviceable'} onPress={() => navigate('/measurement-choice')}>
        {t('serviceabilityContinue')}
      </Button>
    </Page>
  );
}