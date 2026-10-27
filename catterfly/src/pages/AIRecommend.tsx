import React from 'react';
import { RefreshCcw, Sparkles } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { Page } from '../components/layout';
import { DesignThumb } from '../components/catalog';
import { useAIRecommendation } from '../contexts/AIRecommendationContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useNavigate } from '../nav/router';
import { C, ink } from '../theme';
import { Badge, Button, Grid, Txt } from '../ui';

export default function AIRecommend() {
  const navigate = useNavigate();
  const { hero, moreLikeThis, styleTags, refreshPicks } = useAIRecommendation();
  const { t } = useLanguage();

  return (
    <Page title={t('aiRecommendTitle')} contentStyle={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: 32 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <Sparkles size={16} color={C.goldDark} />
        <Txt style={{ fontSize: 12, color: ink(0.5) }}>{t('aiRecommendSubtitle')}</Txt>
      </View>

      <Pressable onPress={() => navigate(`/designs/${hero.id}`)}>
        <DesignThumb design={hero} style={{ height: 256, width: '100%' }} />
      </Pressable>

      <View style={{ marginTop: 16 }}>
        <Txt style={{ fontSize: 12, color: ink(0.5) }}>{t('aiRecommendBasedOn')}</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
          {styleTags.map((tag) => (
            <Badge key={tag} tone="royal">{tag}</Badge>
          ))}
        </View>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 24 }}>
        <Txt display style={{ fontSize: 17, fontWeight: '600' }}>{t('aiRecommendMoreLikeThis')}</Txt>
        <Pressable onPress={refreshPicks} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <RefreshCcw size={12} color={C.goldDark} />
          <Txt style={{ fontSize: 12, fontWeight: '600', color: C.goldDark }}>{t('aiRecommendRefresh')}</Txt>
        </Pressable>
      </View>
      <Grid cols={3} gap={8} style={{ marginTop: 12 }}>
        {moreLikeThis.map((d) => (
          <Pressable key={d.id} onPress={() => navigate(`/designs/${d.id}`)}>
            <DesignThumb design={d} style={{ height: 96, width: '100%' }} />
          </Pressable>
        ))}
      </Grid>

      <Button fullWidth style={{ marginTop: 28 }} onPress={() => navigate('/designs')}>
        {t('aiRecommendViewCollection')}
      </Button>
    </Page>
  );
}
