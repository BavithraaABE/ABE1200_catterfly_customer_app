// LOCATION: src/pages/DesignStudioCategory.tsx   (NEW file)
// One Design Studio category (/design-studio/:category — neck | sleeve | top | bottom) with the two selection methods:
//   OPTION A — CATTERFLY Design Catalogue: browse, search (name or Design ID), filter, view details, select.
//   OPTION B — Upload Own Design: reference images from the phone gallery + optional instructions, saved against the order and sent for CATTERFLY review.
import React, { useMemo, useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { Check, ImagePlus, Info, Search, Trash2, X } from 'lucide-react-native';
import { Alert, Image, Pressable, ScrollView, View } from 'react-native';
import { Page } from '../components/layout';
import { CatalogImage } from '../components/catalog';
import { useDesignStudio, type StudioMethod } from '../contexts/DesignStudioContext';
import { useNavigate, useParams } from '../nav/router';
import { isStudioKey, MAX_REFERENCES_PER_CATEGORY, REFERENCE_DISCLAIMER, REVIEW_NOTICE, searchStudioOptions, studioCategory, studioOptions, type StudioCategoryKey } from '../data/designStudio';
import type { CustomOption } from '../data/customize';
import { C, gld, ink, roy, shadow } from '../theme';
import { Button, Field, Sheet, Txt } from '../ui';

const TABS: { key: StudioMethod; label: string }[] = [
  { key: 'catalogue', label: 'CATTERFLY Catalogue' },
  { key: 'upload', label: 'Upload Your Own' },
];

export default function DesignStudioCategory() {
  const navigate = useNavigate();
  const { category } = useParams<{ category: string }>();
  const studio = useDesignStudio();

  if (!isStudioKey(category)) {
    return (
      <Page title="Design Studio" contentStyle={{ padding: 24 }}>
        <Txt style={{ color: ink(0.6) }}>This design section does not exist.</Txt>
        <Button fullWidth style={{ marginTop: 16 }} onPress={() => navigate('/design-studio', { replace: true })}>Back to Design Studio</Button>
      </Page>
    );
  }
  return <CategoryBody catKey={category} studio={studio} onDone={() => navigate(-1)} />;
}

function CategoryBody({ catKey, studio, onDone }: { catKey: StudioCategoryKey; studio: ReturnType<typeof useDesignStudio>; onDone: () => void }) {
  const cat = studioCategory(catKey);
  const entry = studio.entries[catKey];
  const method = entry.method;
  const done = studio.isDone(catKey);

  return (
    <Page
      title={cat.title}
      contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 16 }}
      bottom={
        <View style={{ gap: 8 }}>
          <Button fullWidth disabled={!done} onPress={onDone}>{done ? `Save ${cat.short.toLowerCase()}` : 'Choose a design to save'}</Button>
          {done && (
            <Pressable onPress={() => { studio.clearCategory(catKey); }} hitSlop={8}>
              <Txt style={{ fontSize: 11.5, fontWeight: '600', color: ink(0.5), textAlign: 'center' }}>Clear this section</Txt>
            </Pressable>
          )}
        </View>
      }
    >
      <Txt style={{ fontSize: 12.5, color: ink(0.55), lineHeight: 18 }}>{cat.subtitle}. Pick how you want to choose:</Txt>

      {/* method switch */}
      <View style={{ flexDirection: 'row', marginTop: 12, padding: 4, borderRadius: 14, backgroundColor: roy(0.07), gap: 4 }}>
        {TABS.map((t) => {
          const on = method === t.key;
          return (
            <Pressable key={t.key} onPress={() => studio.setMethod(catKey, t.key)} style={[{ flex: 1, paddingVertical: 10, borderRadius: 11, alignItems: 'center', backgroundColor: on ? '#fff' : 'transparent' }, on && shadow(3, C.royal, 0.12)]}>
              <Txt style={{ fontSize: 12, fontWeight: on ? '700' : '500', color: on ? C.royal : ink(0.5) }}>{t.label}</Txt>
            </Pressable>
          );
        })}
      </View>

      {method === 'catalogue' ? <CataloguePane catKey={catKey} studio={studio} /> : <UploadPane catKey={catKey} studio={studio} />}
    </Page>
  );
}

/* ------------------------------------------------------------------ OPTION A */
function CataloguePane({ catKey, studio }: { catKey: StudioCategoryKey; studio: ReturnType<typeof useDesignStudio> }) {
  const cat = studioCategory(catKey);
  const selectedId = studio.entries[catKey].catalogue?.optionId;
  const [query, setQuery] = useState('');
  const [filterId, setFilterId] = useState<string | null>(null);
  const [detail, setDetail] = useState<CustomOption | null>(null);

  const all = useMemo(() => studioOptions(catKey), [catKey]);
  const shown = useMemo(() => {
    const f = cat.filters.find((x) => x.id === filterId);
    return searchStudioOptions(all, query).filter((o) => (f ? f.test(o) : true));
  }, [all, query, filterId, cat]);

  const chips = cat.filters.filter((f) => all.some(f.test)); // only filters that match something
  const select = (o: CustomOption) => { studio.selectCatalogue(catKey, selectedId === o.id ? null : o); };

  return (
    <View style={{ marginTop: 14 }}>
      <View style={{ justifyContent: 'center' }}>
        <Field value={query} onChangeText={setQuery} placeholder="Search by name or Design ID (e.g. CF-FN-06)" autoCapitalize="characters" returnKeyType="search" style={{ paddingLeft: 40 }} />
        <View pointerEvents="none" style={{ position: 'absolute', left: 14 }}><Search size={16} color={ink(0.4)} /></View>
      </View>

      {chips.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 12 }}>
          {[{ id: null as string | null, label: 'All' }, ...chips].map((f) => {
            const on = filterId === f.id;
            return (
              <Pressable key={f.id ?? 'all'} onPress={() => setFilterId(f.id)} style={{ borderRadius: 999, paddingHorizontal: 13, paddingVertical: 7, borderWidth: 1, borderColor: on ? C.gold : roy(0.15), backgroundColor: on ? gld(0.2) : '#fff' }}>
                <Txt style={{ fontSize: 11.5, fontWeight: on ? '700' : '500', color: on ? C.royal : ink(0.6) }}>{f.label}</Txt>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      <Txt style={{ fontSize: 11, color: ink(0.45), marginTop: chips.length > 1 ? 0 : 12, marginBottom: 8 }}>{shown.length} design{shown.length === 1 ? '' : 's'}</Txt>

      {shown.length === 0 ? (
        <View style={{ paddingVertical: 36, alignItems: 'center' }}>
          <Txt style={{ fontSize: 13, color: ink(0.5), textAlign: 'center' }}>No designs match your search.</Txt>
          <Pressable onPress={() => { setQuery(''); setFilterId(null); }} style={{ marginTop: 8 }}><Txt style={{ fontSize: 12, fontWeight: '700', color: C.goldDark }}>Clear search & filters</Txt></Pressable>
        </View>
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 }}>
          {shown.map((o) => {
            const on = selectedId === o.id;
            return (
              <Pressable key={o.id} onPress={() => setDetail(o)} style={[{ width: '48%', borderRadius: 16, borderWidth: 2.5, backgroundColor: '#fff', overflow: 'hidden', borderColor: on ? C.gold : 'transparent' }, shadow(on ? 8 : 4, on ? C.gold : C.royal, on ? 0.45 : 0.14)]}>
                <View style={{ height: 150, backgroundColor: ink(0.05) }}>
                  <CatalogImage image={o.image} alt={o.name} style={{ width: '100%', height: '100%' }} />
                  {on && (
                    <View style={{ position: 'absolute', top: 8, right: 8, width: 24, height: 24, borderRadius: 12, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center' }}><Check size={13} color="#fff" /></View>
                  )}
                </View>
                <View style={{ padding: 10 }}>
                  <Txt mono style={{ fontSize: 11.5, fontWeight: '700', letterSpacing: 0.4, color: C.goldDark }}>{o.refId ?? o.id}</Txt>
                  <Txt numberOfLines={2} style={{ fontSize: 12, fontWeight: '600', marginTop: 2, lineHeight: 16 }}>{o.name}</Txt>
                  <Pressable onPress={() => select(o)} hitSlop={6} style={{ marginTop: 8, borderRadius: 999, paddingVertical: 6, alignItems: 'center', backgroundColor: on ? 'rgba(5,150,105,0.1)' : C.gold }}>
                    <Txt style={{ fontSize: 11, fontWeight: '700', color: on ? C.emerald : '#fff' }}>{on ? 'Selected' : 'Select'}</Txt>
                  </Pressable>
                </View>
              </Pressable>
            );
          })}
        </View>
      )}

      {/* design details */}
      <Sheet visible={!!detail} onClose={() => setDetail(null)}>
        {detail && (
          <View>
            <View style={{ height: 300, borderRadius: 16, overflow: 'hidden', backgroundColor: ink(0.05) }}>
              <CatalogImage image={detail.image} alt={detail.name} style={{ width: '100%', height: '100%' }} />
            </View>
            <Txt mono style={{ fontSize: 12, fontWeight: '700', letterSpacing: 0.5, color: C.goldDark, marginTop: 14 }}>Design ID · {detail.refId ?? detail.id}</Txt>
            <Txt display style={{ fontSize: 18, fontWeight: '700', color: C.royal, marginTop: 4 }}>{detail.name}</Txt>
            <Txt style={{ fontSize: 12, color: ink(0.55), marginTop: 4 }}>{cat.short}{detail.description ? ` · ${detail.description}` : ''}</Txt>
            <Button fullWidth style={{ marginTop: 16 }} onPress={() => { select(detail); setDetail(null); }}>
              {selectedId === detail.id ? 'Remove this design' : 'Select this design'}
            </Button>
          </View>
        )}
      </Sheet>
    </View>
  );
}

/* ------------------------------------------------------------------ OPTION B */
function UploadPane({ catKey, studio }: { catKey: StudioCategoryKey; studio: ReturnType<typeof useDesignStudio> }) {
  const cat = studioCategory(catKey);
  const e = studio.entries[catKey];
  const room = MAX_REFERENCES_PER_CATEGORY - e.references.length;

  const pickFromGallery = async () => {
    if (room <= 0) return;
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Gallery access needed', 'Allow photo access in your phone settings to upload a design reference.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85, allowsMultipleSelection: true, selectionLimit: room });
    if (res.canceled) return;
    const added = studio.addReferences(catKey, res.assets.map((a) => ({ uri: a.uri, fileName: a.fileName })));
    if (added < res.assets.length) Alert.alert('Limit reached', `You can add up to ${MAX_REFERENCES_PER_CATEGORY} reference images for ${cat.short.toLowerCase()}.`);
  };

  return (
    <View style={{ marginTop: 14 }}>
      {/* clear communication: references, not guarantees */}
      <View style={{ borderRadius: 14, backgroundColor: '#fffbeb', borderWidth: 1, borderColor: gld(0.5), padding: 13, flexDirection: 'row', gap: 8 }}>
        <Info size={15} color={C.goldDark} style={{ marginTop: 1 }} />
        <View style={{ flex: 1 }}>
          <Txt style={{ fontSize: 12, fontWeight: '700', color: C.royalDark }}>These are design references</Txt>
          <Txt style={{ fontSize: 11.5, color: ink(0.65), lineHeight: 17, marginTop: 3 }}>{REFERENCE_DISCLAIMER}</Txt>
          <Txt style={{ fontSize: 11.5, color: ink(0.65), lineHeight: 17, marginTop: 4 }}>{REVIEW_NOTICE}</Txt>
        </View>
      </View>

      <Txt style={{ fontSize: 11, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.6, color: ink(0.4), marginTop: 18, marginBottom: 6 }}>Reference images ({e.references.length}/{MAX_REFERENCES_PER_CATEGORY})</Txt>
      <Txt style={{ fontSize: 11.5, color: ink(0.5), marginBottom: 10 }}>{cat.uploadHint}</Txt>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {e.references.map((r) => (
          <View key={r.id} style={[{ width: 98, height: 118, borderRadius: 14, overflow: 'hidden', backgroundColor: gld(0.1) }, shadow(2, C.royal, 0.1)]}>
            <Image source={{ uri: r.uri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
            <Pressable onPress={() => studio.removeReference(catKey, r.id)} hitSlop={6} accessibilityLabel="Remove image" style={{ position: 'absolute', top: 5, right: 5, width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(38,5,48,0.75)', alignItems: 'center', justifyContent: 'center' }}>
              <X size={13} color="#fff" />
            </Pressable>
          </View>
        ))}
        {room > 0 && (
          <Pressable onPress={pickFromGallery} style={{ width: 98, height: 118, borderRadius: 14, borderWidth: 2, borderStyle: 'dashed', borderColor: gld(0.45), backgroundColor: gld(0.05), alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <ImagePlus size={20} color={C.goldDark} />
            <Txt style={{ fontSize: 11, fontWeight: '600', color: ink(0.55), textAlign: 'center' }}>Add from gallery</Txt>
          </Pressable>
        )}
      </View>

      <Txt style={{ fontSize: 11, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.6, color: ink(0.4), marginTop: 22, marginBottom: 8 }}>Design instructions (optional)</Txt>
      <Field
        value={e.instructions}
        onChangeText={(v) => studio.setInstructions(catKey, v)}
        placeholder={`Anything the tailor should know about this ${cat.short.toLowerCase()}…`}
        multiline
        maxLength={400}
        style={{ minHeight: 96 }}
      />
      <Txt style={{ fontSize: 10.5, color: ink(0.4), textAlign: 'right', marginTop: 4 }}>{e.instructions.length}/400</Txt>

      {e.references.length > 0 && (
        <Pressable onPress={() => { e.references.forEach((r) => studio.removeReference(catKey, r.id)); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 }}>
          <Trash2 size={13} color={ink(0.45)} />
          <Txt style={{ fontSize: 11.5, color: ink(0.5), fontWeight: '600' }}>Remove all images</Txt>
        </Pressable>
      )}
    </View>
  );
}