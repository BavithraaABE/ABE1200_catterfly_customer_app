import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, TextInput, View } from 'react-native';
import { ArrowLeft, ArrowUpDown, Check, RefreshCw, Search, ShoppingBag, SlidersHorizontal, X } from 'lucide-react-native';
import { AppShell } from '../components/layout';
import { MaterialCard } from '../components/MaterialCard';
import { MaterialFilterSheet } from '../components/MaterialFilterSheet';
import { Sheet, Txt } from '../ui';
import { useNavigate } from '../nav/router';
import { useMaterials } from '../contexts/MaterialContext';
import { useCatalogue } from '../contexts/CatalogueContext';
import { ProductCard, SubChip, subOptionsFor, matchesSub } from './Designs'; // same Chudi cards / fabric chips as Designs > Chudi
import {
  countMaterialFilters,
  EMPTY_MATERIAL_FILTERS,
  filterMaterials,
  MATERIAL_SORTS,
  materialFacets,
  sortMaterials,
  type MaterialFilters,
  type MaterialListFilterKey,
  type MaterialSortKey,
} from '../lib/materialSearch';
import { C, ink, roy } from '../theme';

export default function Materials() {
  const navigate = useNavigate();
  const { materials, status, refresh } = useMaterials();

  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<MaterialFilters>(EMPTY_MATERIAL_FILTERS);
  const [sort, setSort] = useState<MaterialSortKey>('recommended');
  const [filterOpen, setFilterOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);

  // Chudi Designs (fabric chips + cards) shown under the materials
  const { designs } = useCatalogue();
  const [chudiSub, setChudiSub] = useState<string | null>(null);
  const chudi = useMemo(() => designs.filter((d) => d.category === 'Chudi'), [designs]);
  const chudiSubs = useMemo(() => subOptionsFor('Chudi', designs), [designs]);
  const chudiShown = chudiSub && chudiSubs.some((o) => o.id === chudiSub) ? chudi.filter((d) => matchesSub(d, 'Chudi', chudiSub)) : chudi;

  const facets = useMemo(() => materialFacets(materials), [materials]);
  const visible = useMemo(() => sortMaterials(filterMaterials(materials, query, filters), sort), [materials, query, filters, sort]);
  const filterCount = countMaterialFilters(filters);
  const hasQuery = query.trim() !== '';

  const toggle = useCallback((key: MaterialListFilterKey, value: string) => {
    setFilters((f) => {
      const cur = f[key] as string[];
      return { ...f, [key]: cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value] } as MaterialFilters;
    });
  }, []);
  const clearAll = () => { setFilters(EMPTY_MATERIAL_FILTERS); setQuery(''); };
  const sortLabel = MATERIAL_SORTS.find((s) => s.key === sort)?.label ?? 'Sort';

  const pill = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 6, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, backgroundColor: '#fff', borderWidth: 1, borderColor: roy(0.12) };

  return (
    <AppShell scroll={false} header={null}>
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 54, paddingBottom: 30 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable onPress={() => navigate(-1)} style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}><ArrowLeft size={18} color={C.royal} /></Pressable>
          <Pressable onPress={() => void refresh()} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 20, backgroundColor: '#fff' }}><RefreshCw size={13} color={C.goldDark} /><Txt style={{ color: C.royal, fontSize: 10, fontWeight: '600' }}>Refresh</Txt></Pressable>
        </View>
        <Txt style={{ color: C.goldDark, fontSize: 9, fontWeight: '700', letterSpacing: 1.5, marginTop: 22 }}>THE MATERIAL EDIT</Txt>
        <Txt display style={{ color: C.royal, fontSize: 25, fontWeight: '700', marginTop: 4 }}>Shop Chudi Materials</Txt>
        <Txt style={{ color: ink(0.55), fontSize: 11, lineHeight: 17, marginTop: 6 }}>Explore unstitched fabrics, choose your favourite and shop materials independently of tailoring.</Txt>

        {/* Search + Sort / Filter */}
        {status === 'ready' && materials.length > 0 && (
          <View style={{ marginTop: 18 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: roy(0.12), paddingHorizontal: 12 }}>
              <Search size={16} color={C.goldDark} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Search name, material ID, fabric, colour, print…"
                placeholderTextColor={ink(0.35)}
                returnKeyType="search"
                autoCorrect={false}
                style={{ flex: 1, fontSize: 13, color: C.royalDark, paddingVertical: 11 }}
              />
              {hasQuery && (
                <Pressable onPress={() => setQuery('')} hitSlop={8} accessibilityLabel="Clear search"><X size={16} color={ink(0.45)} /></Pressable>
              )}
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 }}>
              <Pressable onPress={() => setSortOpen(true)} accessibilityLabel="Sort" style={[pill, { flexShrink: 1 }]}>
                <ArrowUpDown size={14} color={C.royal} />
                <Txt numberOfLines={1} style={{ fontSize: 11.5, fontWeight: '600', color: C.royal, flexShrink: 1 }}>{sortLabel}</Txt>
              </Pressable>
              <Pressable onPress={() => setFilterOpen(true)} accessibilityLabel="Filters" style={[pill, filterCount > 0 && { backgroundColor: C.royal, borderColor: C.royal }]}>
                <SlidersHorizontal size={14} color={filterCount > 0 ? C.goldLight : C.royal} />
                <Txt style={{ fontSize: 11.5, fontWeight: '600', color: filterCount > 0 ? C.goldLight : C.royal }}>Filter{filterCount > 0 ? ` (${filterCount})` : ''}</Txt>
              </Pressable>
            </View>
            {(filterCount > 0 || hasQuery) && (
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 }}>
                <Txt style={{ fontSize: 12, color: ink(0.55) }}>{visible.length} material{visible.length === 1 ? '' : 's'}</Txt>
                <Pressable onPress={clearAll} hitSlop={8}><Txt style={{ fontSize: 12, fontWeight: '600', color: C.goldDark }}>Clear all</Txt></Pressable>
              </View>
            )}
          </View>
        )}

        {status === 'loading' && <View style={{ paddingVertical: 50, alignItems: 'center' }}><ActivityIndicator color={C.goldDark} /><Txt style={{ color: ink(0.5), fontSize: 11, marginTop: 10 }}>Loading materials…</Txt></View>}
        {status === 'unavailable' && <View style={{ padding: 20, marginTop: 24, borderRadius: 16, backgroundColor: '#fff', alignItems: 'center' }}><Txt style={{ color: C.royal, fontWeight: '700', fontSize: 14 }}>Materials temporarily unavailable</Txt><Txt style={{ color: ink(0.55), textAlign: 'center', fontSize: 11, marginTop: 6 }}>Please check your connection and try again.</Txt><Pressable onPress={() => void refresh()} style={{ marginTop: 14, backgroundColor: C.royal, borderRadius: 20, paddingHorizontal: 18, paddingVertical: 10 }}><Txt style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>Try again</Txt></Pressable></View>}
        {status === 'ready' && materials.length === 0 && <Txt style={{ textAlign: 'center', color: ink(0.5), paddingVertical: 40, fontSize: 12 }}>No materials are available right now.</Txt>}
        {status === 'ready' && materials.length > 0 && visible.length === 0 && (
          <View style={{ alignItems: 'center', paddingVertical: 40 }}>
            <Txt style={{ color: C.royal, fontWeight: '700', fontSize: 14 }}>No materials match</Txt>
            <Txt style={{ color: ink(0.5), fontSize: 11, marginTop: 6, textAlign: 'center' }}>Try a different search or remove some filters.</Txt>
            <Pressable onPress={clearAll} style={{ marginTop: 14, backgroundColor: C.royal, borderRadius: 20, paddingHorizontal: 18, paddingVertical: 10 }}><Txt style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>Clear search & filters</Txt></Pressable>
          </View>
        )}
        {status === 'ready' && visible.length > 0 && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 20 }}>
          {visible.map((material) => (
            <MaterialCard key={material.id} material={material} onView={() => navigate(`/materials/${encodeURIComponent(material.id)}`)} />
          ))}
        </View>}
        {/* Chudi Designs — shop a design by its fabric */}
        {chudi.length > 0 && (
          <View style={{ marginTop: 30 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <Txt display style={{ color: C.royal, fontSize: 19, fontWeight: '700' }}>Chudi Designs</Txt>
              <Pressable onPress={() => navigate('/designs?cat=Chudi')} hitSlop={8}><Txt style={{ color: C.goldDark, fontSize: 11, fontWeight: '700' }}>Open in Designs</Txt></Pressable>
            </View>
            {chudiSubs.length > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 4, paddingBottom: 14 }}>
                <SubChip label="All" active={chudiSub === null} onPress={() => setChudiSub(null)} image={undefined} />
                {chudiSubs.map((o) => (
                  <SubChip key={o.id} label={o.label} image={o.image} active={chudiSub === o.id} onPress={() => setChudiSub(chudiSub === o.id ? null : o.id)} />
                ))}
              </ScrollView>
            )}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 }}>
              {chudiShown.map((d) => (
                <View key={d.id} style={{ width: '50%', paddingHorizontal: 5, marginBottom: 20 }}>
                  <ProductCard design={d} onOpen={() => navigate(`/designs/${d.id}`)} />
                </View>
              ))}
            </View>
          </View>
        )}
        <View style={{ marginTop: 22, padding: 13, borderRadius: 13, backgroundColor: '#f5edf2', flexDirection: 'row', gap: 9, alignItems: 'center' }}>
          <ShoppingBag size={16} color={C.goldDark} />
          <Txt style={{ flex: 1, color: ink(0.65), fontSize: 9.5, lineHeight: 15 }}>Buy unstitched material on its own — no measurements, representative visit, design selection or stitching details needed. Available even where tailoring service is not.</Txt>
        </View>
      </ScrollView>

      <Sheet visible={sortOpen} onClose={() => setSortOpen(false)}>
        <Txt display style={{ fontSize: 16, fontWeight: '600', marginBottom: 8 }}>Sort by</Txt>
        {MATERIAL_SORTS.map((s) => (
          <Pressable key={s.key} onPress={() => { setSort(s.key); setSortOpen(false); }} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: ink(0.06) }}>
            <Txt style={{ fontSize: 14, fontWeight: sort === s.key ? '700' : '400', color: sort === s.key ? C.royal : C.royalDark }}>{s.label}</Txt>
            {sort === s.key && <Check size={18} color={C.goldDark} />}
          </Pressable>
        ))}
      </Sheet>

      {filterOpen && (
        <MaterialFilterSheet
          filters={filters}
          facets={facets}
          resultCount={visible.length}
          onToggle={toggle}
          onOffersOnly={(on) => setFilters((f) => ({ ...f, offersOnly: on }))}
          onClear={() => setFilters(EMPTY_MATERIAL_FILTERS)}
          onClose={() => setFilterOpen(false)}
        />
      )}
    </AppShell>
  );
}