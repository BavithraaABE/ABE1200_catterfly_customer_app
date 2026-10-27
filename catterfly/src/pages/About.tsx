import React from 'react';
import { View } from 'react-native';
import { Page, Logo } from '../components/layout';
import { useLanguage } from '../contexts/LanguageContext';
import { ink } from '../theme';
import { Card, Grid, Txt } from '../ui';

export default function About() {
  const { t } = useLanguage();
  const features = [
    ['aboutFeature1Title', 'aboutFeature1Sub'],
    ['aboutFeature2Title', 'aboutFeature2Sub'],
    ['aboutFeature3Title', 'aboutFeature3Sub'],
    ['aboutFeature4Title', 'aboutFeature4Sub'],
  ] as const;

  return (
    <Page title={t('aboutUs')} contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32, alignItems: 'center' }}>
      <Logo size={130} />
      <Txt style={{ fontSize: 14, color: ink(0.6), lineHeight: 21, textAlign: 'center', marginTop: 24 }}>{t('aboutDescription')}</Txt>
      <Grid cols={2} gap={12} style={{ width: '100%', marginTop: 32 }}>
        {features.map(([titleKey, subKey]) => (
          <Card key={titleKey}>
            <Txt style={{ fontSize: 12, fontWeight: '600' }}>{t(titleKey)}</Txt>
            <Txt style={{ fontSize: 11, color: ink(0.45), marginTop: 2 }}>{t(subKey)}</Txt>
          </Card>
        ))}
      </Grid>
    </Page>
  );
}
void View;
