import React from 'react';
import { Check, Crown } from 'lucide-react-native';
import { View } from 'react-native';
import { Page } from '../components/layout';
import { useSubscription } from '../contexts/SubscriptionContext';
import { useLanguage } from '../contexts/LanguageContext';
import { C, ink } from '../theme';
import { Button, Card, Sheen, Silk, Txt } from '../ui';

const perkKeys = ['perkFreeMeasurement', 'perkPriorityTailoring', 'perkEarlyAccess', 'perkFreeAlterations', 'perkStyleConsultant'] as const;

export default function Subscription() {
  const { isMember, renewalDate, subscribe, cancel } = useSubscription();
  const { t } = useLanguage();

  return (
    <Page title={t('catterflyPlus')} contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32 }}>
      <Silk style={{ borderRadius: 20, padding: 24, alignItems: 'center' }}>
        <Sheen />
        <Crown size={28} color={C.goldLight} />
        <Txt display style={{ color: '#fdf6ec', fontSize: 20, fontWeight: '600', marginTop: 8 }}>{t('catterflyPlus')}</Txt>
        <Txt style={{ color: 'rgba(253,246,236,0.6)', fontSize: 12, marginTop: 4 }}>{t('subscriptionTagline')}</Txt>
        {isMember && <Txt style={{ color: C.goldLight, fontSize: 12, marginTop: 12 }}>{t('subscriptionRenews')} {renewalDate}</Txt>}
      </Silk>

      <View style={{ marginTop: 24, gap: 12 }}>
        {perkKeys.map((k) => (
          <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(212,166,97,0.15)', alignItems: 'center', justifyContent: 'center' }}>
              <Check size={12} color={C.goldDark} />
            </View>
            <Txt style={{ fontSize: 14, color: ink(0.8), flex: 1 }}>{t(k)}</Txt>
          </View>
        ))}
      </View>

      <Card style={{ marginTop: 28, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View>
          <Txt style={{ fontSize: 14, fontWeight: '600' }}>{t('subscriptionAnnualMembership')}</Txt>
          <Txt style={{ fontSize: 12, color: ink(0.5) }}>{t('subscriptionBilledYearly')}</Txt>
        </View>
        <Txt display style={{ fontSize: 18, fontWeight: '600', color: C.goldDark }}>₹1,499</Txt>
      </Card>

      {isMember ? (
        <Button variant="outline" fullWidth style={{ marginTop: 24 }} onPress={cancel}>{t('subscriptionCancel')}</Button>
      ) : (
        <Button fullWidth style={{ marginTop: 24 }} onPress={subscribe}>{t('subscriptionJoin')}</Button>
      )}
    </Page>
  );
}
