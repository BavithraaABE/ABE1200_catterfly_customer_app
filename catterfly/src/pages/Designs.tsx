// LOCATION: src/pages/Designs.tsx   (REPLACE the existing file)
import React, { useEffect, useState } from 'react';
import { ArrowRight, Camera, Search, SlidersHorizontal } from 'lucide-react-native';
import { Image, Pressable, ScrollView, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { AppShell } from '../components/layout';
import { DesignThumb, CatalogImage } from '../components/catalog';
import { DesignFilterSheet } from '../components/DesignFilterSheet';
import { categories } from '../data/designs';
import { blouseWorkTypes } from '../data/customize';
import { useCatalogue } from '../contexts/CatalogueContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useNavigate, useSearchParams } from '../nav/router';
import { C, GOLD_GRADIENT, gld, ink, roy, shadow } from '../theme';
import { Grid, Txt } from '../ui';

function CustomHeroCard({ label, title, description, image, gems }: { label: string; title: string; description: string; image: string; gems?: string[] }) {
  const { t } = useLanguage();
  return (
    <View style={[{ borderRadius: 24, overflow: 'hidden', borderWidth: 1, borderColor: gld(0.6), aspectRatio: 0.82 }, shadow(16, C.royalDark, 0.3)]}>
      <CatalogImage image={image} alt={title} fit="cover" style={{ position: 'absolute', width: '100%', height: '100%' }} />
      <LinearGradient colors={['rgba(38,5,48,0.85)', 'rgba(38,5,48,0.15)', 'transparent']} locations={[0, 0.5, 1]} start={{ x: 0.5, y: 1 }} end={{ x: 0.5, y: 0 }} style={{ position: 'absolute', width: '100%', height: '100%' }} />
      <View style={{ position: 'absolute', top: 16, left: 16, borderRadius: 999, overflow: 'hidden' }}>
        <LinearGradient colors={GOLD_GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingHorizontal: 10, paddingVertical: 5 }}>
          <Txt style={{ fontSize: 10, fontWeight: '800', letterSpacing: 0.5 }}>{label}</Txt>
        </LinearGradient>
      </View>
      <View style={{ position: 'absolute', left: 20, right: 20, bottom: 20 }}>
        <Txt display style={{ color: '#fff', fontSize: 22, fontWeight: '800' }}>{title}</Txt>
        <Txt style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12, marginTop: 6, lineHeight: 18 }}>{description}</Txt>
        {gems && (
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 12 }}>
            {gems.map((g, i) => (
              <View key={i} style={{ width: 10, height: 10, borderRadius: 5, borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)', backgroundColor: g }} />
            ))}
          </View>
        )}
        <View style={{ marginTop: 16, alignSelf: 'flex-start', borderRadius: 999, overflow: 'hidden' }}>
          <LinearGradient colors={GOLD_GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 10 }}>
            <Txt style={{ fontSize: 13, fontWeight: '800' }}>{t('startCustomizing')}</Txt>
            <ArrowRight size={14} color={C.royalDark} />
          </LinearGradient>
        </View>
      </View>
    </View>
  );
}

export default function Designs() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { query, setQuery, activeCategory, setActiveCategory, filtered, activeFilterCount, clearFilters } = useCatalogue();
  const [filterOpen, setFilterOpen] = useState(false);
  const { t } = useLanguage();

  useEffect(() => {
    const cat = params.get('cat');
    if (cat) setActiveCategory(cat as typeof activeCategory);
    const q = params.get('q');
    if (q) setQuery(q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tabs = ['For You', ...categories] as const;
  const tabLabel = (tab: string) => (tab === 'For You' ? t('designsForYou') : tab);

  return (
    <AppShell scroll={false} header={null}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 56, paddingBottom: 24 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Txt display style={{ fontSize: 20, fontWeight: '600' }}>{t('designsTitle')}</Txt>
          <Pressable onPress={() => navigate('/design-upload')} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#fff', borderWidth: 1, borderColor: gld(0.3), alignItems: 'center', justifyContent: 'center' }}>
            <Camera size={16} color={C.royal} />
          </Pressable>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 16 }}>
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 999, backgroundColor: '#fff', borderWidth: 1, borderColor: roy(0.1), paddingHorizontal: 16, paddingVertical: 10 }}>
            <Search size={15} color={ink(0.4)} />
            <TextInput value={query} onChangeText={setQuery} placeholder={t('designsSearchPlaceholder')} placeholderTextColor={ink(0.35)} style={{ flex: 1, fontSize: 14, color: C.royalDark, padding: 0 }} />
          </View>
          <Pressable onPress={() => setFilterOpen(true)} accessibilityLabel="Filters" style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: C.royal, alignItems: 'center', justifyContent: 'center' }}>
            <SlidersHorizontal size={16} color={C.goldLight} />
            {activeFilterCount > 0 && (
              <View style={{ position: 'absolute', top: -4, right: -4, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center' }}>
                <Txt style={{ fontSize: 10, fontWeight: '700', color: C.royalDark }}>{activeFilterCount}</Txt>
              </View>
            )}
          </Pressable>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginTop: 16, paddingBottom: 2 }}>
          {tabs.map((tab) => {
            const active = activeCategory === tab;
            return (
              <Pressable key={tab} onPress={() => setActiveCategory(tab)} style={{ borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: active ? C.royal : '#fff', borderWidth: active ? 0 : 1, borderColor: roy(0.1) }}>
                <Txt style={{ fontSize: 12, fontWeight: '500', color: active ? C.goldLight : ink(0.6) }}>{tabLabel(tab)}</Txt>
              </Pressable>
            );
          })}
        </ScrollView>

        {activeCategory === 'Kurti' && (
          <Pressable onPress={() => navigate('/customize/kurti')} style={{ marginTop: 20 }}>
            <CustomHeroCard label={t('customFullyCustom')} title={t('customKurtiTitle')} description={t('customKurtiDesc')} image="custom_kuthi.png" />
          </Pressable>
        )}
        {activeCategory === 'Blouse' && (
          <Pressable onPress={() => navigate('/customize/blouse')} style={{ marginTop: 20 }}>
            <CustomHeroCard label={t('customFullyCustom')} title={t('customBlouseTitle')} description={t('customBlouseDesc')} image="custom_blouse.png" gems={blouseWorkTypes.map((w) => w.gemColor)} />
          </Pressable>
        )}

        {(activeFilterCount > 0 || query.trim() !== '') && (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 }}>
            <Txt style={{ fontSize: 12, color: ink(0.55) }}>{filtered.length} design{filtered.length === 1 ? '' : 's'}</Txt>
            {activeFilterCount > 0 && (
              <Pressable onPress={clearFilters} hitSlop={8}>
                <Txt style={{ fontSize: 12, fontWeight: '600', color: C.goldDark }}>Clear filters</Txt>
              </Pressable>
            )}
          </View>
        )}

        <Grid cols={2} gap={12} style={{ marginTop: 20 }}>
          {filtered.map((d) => (
            <Pressable key={d.id} onPress={() => navigate(`/designs/${d.id}`)}>
              <DesignThumb design={d} style={{ height: 176, width: '100%' }} />
              <Txt numberOfLines={1} style={{ fontSize: 12, fontWeight: '600', marginTop: 8 }}>{d.name}</Txt>
              {d.designCode ? <Txt style={{ fontSize: 10, color: ink(0.4), marginTop: 1 }}>{d.designCode}</Txt> : null}
              <Txt style={{ fontSize: 12, color: C.goldDark, fontWeight: '700' }}>₹{d.price.toLocaleString('en-IN')}</Txt>
            </Pressable>
          ))}
        </Grid>
        {filtered.length === 0 && <Txt style={{ textAlign: 'center', color: ink(0.4), fontSize: 14, paddingVertical: 40 }}>{t('designsNoMatch')}</Txt>}
      </ScrollView>
      {filterOpen && <DesignFilterSheet onClose={() => setFilterOpen(false)} resultCount={filtered.length} />}
    </AppShell>
  );
}