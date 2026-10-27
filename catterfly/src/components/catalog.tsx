// LOCATION: src/components/catalog.tsx   (REPLACE the existing file)
import React, { useRef, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions, type ImageProps, type ImageStyle, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Check, Sparkles, X } from 'lucide-react-native';
import type { Design } from '../types';
import { resolveCatalogImage } from '../lib/catalogImages';
import { gradientColors } from '../lib/gradients';
import { COLOR_SWATCHES, type ColorSwatch } from '../data/colors';
import { useLanguage } from '../contexts/LanguageContext';
import { C, GOLD_GRADIENT, gld, ink, roy } from '../theme';
import { Sheen, Sheet, Txt } from '../ui';

/**
 * Catalogue image with save/drag protection. On native there is no long-press "save image" menu;
 * on web (Expo web / mobile browsers) we block drag, right-click and the iOS touch callout.
 */
export function ProtectedImage({ style, ...rest }: ImageProps) {
  const webProps: any = Platform.OS === 'web' ? { draggable: false, onContextMenu: (e: any) => e?.preventDefault?.() } : {};
  const webStyle: any = Platform.OS === 'web' ? { userSelect: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none', WebkitUserDrag: 'none' } : null;
  return <Image {...rest} {...webProps} style={[style, webStyle]} />;
}

/** Faint repeating "CATTERFLY" mark laid over catalogue photos. Ignores touches. */
export function CatalogWatermark({ width, height }: { width: number; height: number }) {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      <View
        style={{
          position: 'absolute',
          left: -width * 0.25,
          top: -height * 0.25,
          width: width * 1.5,
          height: height * 1.5,
          justifyContent: 'space-around',
          transform: [{ rotate: '-28deg' }],
        }}
      >
        {Array.from({ length: 8 }).map((_, r) => (
          <View key={r} style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
            {Array.from({ length: 3 }).map((__, c) => (
              <Txt
                key={c}
                style={{ fontSize: 13, fontWeight: '700', letterSpacing: 3, color: 'rgba(255,255,255,0.3)', textShadowColor: 'rgba(0,0,0,0.25)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 2 }}
              >
                CATTERFLY
              </Txt>
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

/** Bundled catalogue photo by filename. Falls back to a soft placeholder if the file was never shipped. */
export function CatalogImage({
  image,
  fit = 'contain',
  style,
}: {
  image: string;
  alt?: string;
  fit?: 'contain' | 'cover';
  style?: StyleProp<ImageStyle>;
}) {
  const src = resolveCatalogImage(image);
  if (!src) return <View style={[{ backgroundColor: roy(0.06), alignItems: 'center', justifyContent: 'center' }, style as StyleProp<ViewStyle>]}><Sparkles size={20} color={gld(0.6)} /></View>;
  return <ProtectedImage source={src} resizeMode={fit} style={style} />;
}

export function DesignThumb({ design, style }: { design: Design; style?: StyleProp<ViewStyle> }) {
  const src = design.images?.full ? resolveCatalogImage(design.images.full) : undefined;
  const [from, to] = gradientColors(design.gradient);
  return (
    <View style={[{ borderRadius: 16, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }, style]}>
      <LinearGradient colors={[from, to]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      {design.customImageUri ? (
        <Image source={{ uri: design.customImageUri }} resizeMode="cover" style={StyleSheet.absoluteFill} />
      ) : src ? (
        <ProtectedImage source={src} resizeMode="cover" style={StyleSheet.absoluteFill} />
      ) : (
        <>
          <Sheen />
          <Sparkles size={24} strokeWidth={1.25} color="rgba(255,255,255,0.7)" />
        </>
      )}
      {design.aiPick && (
        <View style={{ position: 'absolute', top: 8, left: 8, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.9)', paddingHorizontal: 8, paddingVertical: 2 }}>
          <Txt style={{ fontSize: 10, fontWeight: '600', color: C.goldDark }}>AI Pick</Txt>
        </View>
      )}
      {design.trending && (
        <View style={{ position: 'absolute', top: 8, right: 8, borderRadius: 999, backgroundColor: 'rgba(38,5,48,0.8)', paddingHorizontal: 8, paddingVertical: 2 }}>
          <Txt style={{ fontSize: 10, fontWeight: '600', color: C.goldLight }}>Trending</Txt>
        </View>
      )}
    </View>
  );
}

const VIEW_LABELS: { key: keyof NonNullable<Design['images']>; label: string }[] = [
  { key: 'full', label: 'Front' },
  { key: 'side', label: 'Side' },
  { key: 'back', label: 'Back' },
  { key: 'closeup1', label: 'Closeup 1' },
  { key: 'closeup2', label: 'Closeup 2' },
];

/** Swipeable / tappable multi-angle gallery with thumbnail strip. */
export function DesignGallery({ design, width }: { design: Design; width?: number }) {
  const { width: winW } = useWindowDimensions();
  const w = width ?? winW - 40;
  const h = w / 0.82;
  const views = VIEW_LABELS.filter(({ key }) => design.images?.[key]);
  const [active, setActive] = useState(0);
  const scroller = useRef<ScrollView>(null);
  if (views.length === 0) return null;

  const goTo = (i: number, animated = true) => {
    const c = Math.max(0, Math.min(views.length - 1, i));
    setActive(c);
    scroller.current?.scrollTo({ x: c * w, animated });
  };

  return (
    <View>
      <View style={{ width: w, height: h, borderRadius: 16, overflow: 'hidden', backgroundColor: ink(0.05) }}>
        <ScrollView
          ref={scroller}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(e) => setActive(Math.round(e.nativeEvent.contentOffset.x / w))}
        >
          {views.map(({ key }) => (
            <Pressable key={key} onPress={() => views.length > 1 && goTo((active + 1) % views.length)}>
              {resolveCatalogImage(design.images![key]) ? (
                <ProtectedImage source={resolveCatalogImage(design.images![key])} resizeMode="cover" style={{ width: w, height: h }} />
              ) : (
                <View style={{ width: w, height: h }} />
              )}
            </Pressable>
          ))}
        </ScrollView>
        <CatalogWatermark width={w} height={h} />
        {views.length > 1 && (
          <View pointerEvents="none" style={{ position: 'absolute', bottom: 8, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 6 }}>
            {views.map((_, i) => (
              <View key={i} style={{ height: 6, width: i === active ? 16 : 6, borderRadius: 3, backgroundColor: i === active ? C.gold : 'rgba(255,255,255,0.7)' }} />
            ))}
          </View>
        )}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 12 }} contentContainerStyle={{ gap: 8, paddingBottom: 4 }}>
        {views.map(({ key, label }, i) => (
          <Pressable
            key={key}
            onPress={() => goTo(i)}
            accessibilityLabel={label}
            style={{ width: 56, height: 56, borderRadius: 12, overflow: 'hidden', borderWidth: 2, borderColor: active === i ? C.gold : 'transparent' }}
          >
            {resolveCatalogImage(design.images![key]) && (
              <ProtectedImage source={resolveCatalogImage(design.images![key])} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
            )}
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

export interface FilterOption {
  id: string;
  name: string;
}

export function ColorFilterSheet({
  swatches = COLOR_SWATCHES,
  selectedIds,
  onToggle,
  onClear,
  onClose,
  title,
  fabricOptions,
  selectedFabricIds = [],
  onToggleFabric,
  onClearFabric,
}: {
  swatches?: ColorSwatch[];
  selectedIds: string[];
  onToggle: (id: string) => void;
  onClear: () => void;
  onClose: () => void;
  title?: string;
  fabricOptions?: FilterOption[];
  selectedFabricIds?: string[];
  onToggleFabric?: (id: string) => void;
  onClearFabric?: () => void;
}) {
  const { t } = useLanguage();
  const hasFabricTab = !!fabricOptions && fabricOptions.length > 0 && !!onToggleFabric;
  const [tab, setTab] = useState<'color' | 'fabric'>('color');
  const clearActive = () => (tab === 'fabric' && onClearFabric ? onClearFabric() : onClear());
  const clearDisabled = tab === 'fabric' ? selectedFabricIds.length === 0 : selectedIds.length === 0;

  const TabBtn = ({ id, label, count }: { id: 'color' | 'fabric'; label: string; count: number }) => (
    <Pressable
      onPress={() => setTab(id)}
      style={{ flex: 1, borderRadius: 999, paddingVertical: 8, alignItems: 'center', backgroundColor: tab === id ? C.royal : roy(0.05) }}
    >
      <Txt style={{ fontSize: 12, fontWeight: '600', color: tab === id ? C.goldLight : ink(0.6) }}>
        {label}
        {count > 0 ? ` (${count})` : ''}
      </Txt>
    </Pressable>
  );

  return (
    <Sheet visible onClose={onClose}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
        <Txt display style={{ fontSize: 16, fontWeight: '600' }}>{title ?? t('filterColorTitle')}</Txt>
        <Pressable onPress={onClose} style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: roy(0.05), alignItems: 'center', justifyContent: 'center' }}>
          <X size={14} color={ink(0.5)} />
        </Pressable>
      </View>

      {hasFabricTab ? (
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12, marginBottom: 16 }}>
          <TabBtn id="color" label={t('filterTabColor')} count={selectedIds.length} />
          <TabBtn id="fabric" label={t('filterTabFabric')} count={selectedFabricIds.length} />
        </View>
      ) : (
        <Txt style={{ fontSize: 12, color: ink(0.45), marginTop: 4, marginBottom: 16 }}>{t('filterColorSubtitle')}</Txt>
      )}

      {tab === 'color' && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {swatches.map((sw) => {
            const selected = selectedIds.includes(sw.id);
            const darkCheck = ['white', 'ivory', 'gold', 'yellow'].includes(sw.id);
            return (
              <Pressable key={sw.id} onPress={() => onToggle(sw.id)} style={{ width: '25%', alignItems: 'center', marginBottom: 14, gap: 6 }}>
                <View
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 22,
                    backgroundColor: sw.hex,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: selected ? 2 : 1,
                    borderColor: selected ? C.royal : roy(0.15),
                  }}
                >
                  {selected && <Check size={16} color={darkCheck ? C.royalDark : '#fff'} />}
                </View>
                <Txt style={{ fontSize: 10.5, color: ink(0.7), textAlign: 'center' }}>{sw.name}</Txt>
              </Pressable>
            );
          })}
        </View>
      )}

      {tab === 'fabric' && hasFabricTab && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {fabricOptions!.map((o) => {
            const selected = selectedFabricIds.includes(o.id);
            return (
              <Pressable
                key={o.id}
                onPress={() => onToggleFabric!(o.id)}
                style={{ borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: selected ? C.royal : '#fff', borderWidth: selected ? 0 : 1, borderColor: roy(0.15) }}
              >
                <Txt style={{ fontSize: 12, fontWeight: '500', color: selected ? C.goldLight : ink(0.7) }}>{o.name}</Txt>
              </Pressable>
            );
          })}
        </View>
      )}

      <View style={{ flexDirection: 'row', gap: 12, marginTop: 24 }}>
        <Pressable
          onPress={clearActive}
          disabled={clearDisabled}
          style={{ flex: 1, borderRadius: 999, paddingVertical: 12, alignItems: 'center', borderWidth: 1, borderColor: roy(0.2), opacity: clearDisabled ? 0.4 : 1 }}
        >
          <Txt style={{ fontSize: 14, fontWeight: '500', color: ink(0.7) }}>{t('filterClearAll')}</Txt>
        </Pressable>
        <Pressable onPress={onClose} style={{ flex: 1, borderRadius: 999, overflow: 'hidden' }}>
          <LinearGradient colors={GOLD_GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingVertical: 12, alignItems: 'center' }}>
            <Txt style={{ fontSize: 14, fontWeight: '600' }}>{t('filterApply')}</Txt>
          </LinearGradient>
          <Sheen />
        </Pressable>
      </View>
    </Sheet>
  );
}