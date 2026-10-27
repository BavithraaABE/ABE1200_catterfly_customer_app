import React from 'react';
import { Check, Gift } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { Page } from '../components/layout';
import { useOffers } from '../contexts/OffersContext';
import { useLanguage } from '../contexts/LanguageContext';
import { C, ink } from '../theme';
import { Card, Sheen, Silk, Txt } from '../ui';

export default function Offers() {
  const { offers, appliedCode, applyCode } = useOffers();
  const { t } = useLanguage();

  return (
    <Page title={t('offersTitle')} contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32 }}>
      <Silk style={{ borderRadius: 20, padding: 20, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <Sheen />
        <Gift size={26} color={C.goldLight} />
        <View>
          <Txt display style={{ color: '#fdf6ec', fontSize: 17, fontWeight: '600' }}>{t('offersFlat10')}</Txt>
          <Txt style={{ color: 'rgba(253,246,236,0.6)', fontSize: 12 }}>{t('offersFirstOrder')}</Txt>
        </View>
      </Silk>

      <Txt style={{ fontSize: 12, color: ink(0.5), marginTop: 24, marginBottom: 8 }}>{t('offersAvailable')}</Txt>
      <View style={{ gap: 10 }}>
        {offers.map((o) => {
          const applied = appliedCode === o.code || o.applied;
          return (
            <Card key={o.id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Txt style={{ fontSize: 14, fontWeight: '600' }}>{o.title}</Txt>
                <Txt style={{ fontSize: 12, color: ink(0.5) }}>{o.description} · {t('offersCode')} {o.code}</Txt>
              </View>
              <Pressable
                onPress={() => applyCode(o.code)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6, backgroundColor: applied ? '#ecfdf5' : 'rgba(184,87,122,0.1)' }}
              >
                {applied && <Check size={12} color={C.emerald} />}
                <Txt style={{ fontSize: 12, fontWeight: '700', color: applied ? C.emerald : C.blush }}>{applied ? t('offersApplied') : t('offersApply')}</Txt>
              </Pressable>
            </Card>
          );
        })}
      </View>
    </Page>
  );
}
