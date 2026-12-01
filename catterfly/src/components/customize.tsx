// LOCATION: src/components/customize.tsx   (REPLACE the existing file)
// CHANGE: GeneratedLookGallery takes an optional `extra` block (combined-design summary, save / confirm actions, disclaimer) shown under the angle thumbnails,
//         and `disableRegenerate`. Existing callers (Blouse flow) are unaffected.
// EARLIER: the generated look preview can be tapped to open a full-screen zoomable viewer (all angles, swipe + zoom).
import React, { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeft, BookmarkCheck, CalendarClock, Check, ChevronLeft, ChevronRight, Pencil, RefreshCw, Ruler, Share2, ShoppingCart } from 'lucide-react-native';
import { displayLabel, GARMENT_ANGLES, type AngleResult, type CustomOption, type GarmentAngle, type MeasurementOption } from '../data/customize';
import { useLanguage } from '../contexts/LanguageContext';
import { C, GOLD_GRADIENT, gld, ink, roy, shadow } from '../theme';
import { Button, Card, Spinner, Txt } from '../ui';
import { CatalogImage } from './catalog';
import { ZoomableImageModal } from './ZoomableImageModal';
import { useOffers } from '../contexts/OffersContext';
import { offerBenefit } from '../lib/offerRules';

const ringShadow = (selected: boolean, accent: string) =>
  selected ? { borderColor: accent, ...shadow(8, accent, 0.5) } : { borderColor: 'transparent', ...shadow(4, C.royal, 0.16) };

export function OptionCard({
  option,
  selected,
  onSelect,
  accent = C.gold,
}: {
  option: CustomOption;
  selected: boolean;
  onSelect: () => void;
  accent?: string;
}) {
  const out = !!option.unavailable;
  const isMaterial = !!option.materialId;
  const low = option.availability === 'low_stock';
  const { offers } = useOffers();
  const materialImages = Array.from(new Set([option.image, ...(option.images ?? [])].filter(Boolean)));
  const discount = option.mrp && option.mrp > (option.price ?? 0)
    ? Math.round(((option.mrp - (option.price ?? 0)) / option.mrp) * 100)
    : 0;
  const activeOffers = isMaterial
    ? offers
        .filter((offer) => !offer.expiresAt || offer.expiresAt > Date.now())
        .map((offer) => ({ offer, benefit: offerBenefit(offer.code, option.price ?? 0, 'Chudi') }))
        .filter(({ benefit }) => benefit.lockedBy !== 'category')
    : [];

  return (
    <Pressable
      onPress={out ? undefined : onSelect}
      disabled={out}
      accessibilityState={{ disabled: out, selected }}
      style={[{ borderRadius: 16, borderWidth: 3, backgroundColor: '#fff', overflow: 'hidden', opacity: out ? 0.6 : 1 }, ringShadow(selected && !out, accent)]}
    >
      <View style={{ height: 154, backgroundColor: ink(0.05) }}>
        <CatalogImage image={option.image} alt={option.name} style={{ width: '100%', height: '100%' }} />
        {selected && !out && (
          <View style={{ position: 'absolute', top: 8, right: 8, width: 24, height: 24, borderRadius: 12, backgroundColor: accent, alignItems: 'center', justifyContent: 'center' }}>
            <Check size={13} color="#fff" />
          </View>
        )}
        {discount > 0 && (
          <View style={{ position: 'absolute', top: 8, left: 8, borderRadius: 8, backgroundColor: C.royal, paddingHorizontal: 8, paddingVertical: 4 }}>
            <Txt style={{ color: C.goldLight, fontSize: 10, fontWeight: '800' }}>{discount}% OFF</Txt>
          </View>
        )}
        {out && (
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, top: 0, backgroundColor: 'rgba(255,255,255,0.45)', alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ borderRadius: 999, backgroundColor: C.red, paddingHorizontal: 12, paddingVertical: 5 }}>
              <Txt style={{ fontSize: 11, fontWeight: '700', color: '#fff', letterSpacing: 0.3 }}>Out of Stock</Txt>
            </View>
          </View>
        )}
      </View>
      <View style={{ paddingHorizontal: 12, paddingVertical: 10 }}>
        <Txt mono={!!option.refId} style={{ fontSize: option.refId ? 12.5 : 13, fontWeight: '700', lineHeight: 17, letterSpacing: option.refId ? 0.4 : 0 }}>
          {displayLabel(option)}
        </Txt>
        {isMaterial ? (
          <>
            <Txt style={{ fontSize: 10, color: ink(0.48), marginTop: 3 }}>Material ID: {option.materialId}</Txt>
            <Txt numberOfLines={2} style={{ fontSize: 11, color: ink(0.55), marginTop: 3 }}>
              {[option.fabricCategory, option.fabricType, option.colourLabel, option.printType].filter(Boolean).join(' · ')}
            </Txt>
            {materialImages.length > 1 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingTop: 8 }}>
                {materialImages.slice(1).map((image, index) => (
                  <View key={`${image}-${index}`} style={{ width: 42, height: 42, borderRadius: 8, overflow: 'hidden', backgroundColor: ink(0.05) }}>
                    <CatalogImage image={image} fit="cover" style={{ width: '100%', height: '100%' }} />
                  </View>
                ))}
              </ScrollView>
            )}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 7, gap: 6 }}>
              <View style={{ flex: 1 }}>
                {option.price != null && (
                  <Txt style={{ fontSize: 12, fontWeight: '700', color: C.goldDark }}>
                    ₹{option.price.toLocaleString('en-IN')}
                    <Txt style={{ fontSize: 10, fontWeight: '400', color: ink(0.45) }}> {option.priceUnit ?? ''}</Txt>
                  </Txt>
                )}
                {discount > 0 && option.mrp != null && (
                  <Txt style={{ fontSize: 10, color: ink(0.45), textDecorationLine: 'line-through' }}>MRP ₹{option.mrp.toLocaleString('en-IN')}</Txt>
                )}
              </View>
              <View style={{ borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, backgroundColor: out ? 'rgba(239,68,68,0.12)' : low ? 'rgba(217,119,6,0.14)' : 'rgba(5,150,105,0.12)' }}>
                <Txt style={{ fontSize: 10, fontWeight: '700', color: out ? C.red : low ? '#b45309' : C.emerald }}>
                  {out ? 'Out of Stock' : low ? `Low Stock · ${option.quantity ?? 0} left` : 'In Stock'}
                </Txt>
              </View>
            </View>
            {activeOffers.length > 0 && (
              <View style={{ marginTop: 8, borderTopWidth: 1, borderTopColor: ink(0.07), paddingTop: 7, gap: 5 }}>
                <Txt style={{ fontSize: 10, fontWeight: '700', color: C.royal }}>Available offers</Txt>
                {activeOffers.map(({ offer, benefit }) => (
                  <Txt key={offer.id} numberOfLines={2} style={{ fontSize: 10, color: ink(0.6), lineHeight: 14 }}>
                    {offer.title} · {offer.code} · {benefit.eligible ? (benefit.freeShip ? 'Free delivery' : `Save ₹${benefit.saving.toLocaleString('en-IN')}`) : `Add ₹${benefit.shortBy.toLocaleString('en-IN')} more to unlock`}
                  </Txt>
                ))}
              </View>
            )}
          </>
        ) : option.description ? (
          <Txt numberOfLines={2} style={{ fontSize: 11, color: ink(0.5), marginTop: 2, lineHeight: 15 }}>
            {option.description}
          </Txt>
        ) : null}
      </View>
    </Pressable>
  );
}

export function WorkTypeCarousel({ images, name }: { images: string[]; name: string }) {
  const [index, setIndex] = useState(0);
  const total = images.length;
  const Arrow = ({ side, onPress }: { side: 'left' | 'right'; onPress: () => void }) => (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityLabel={`${name} ${side}`}
      style={{ position: 'absolute', [side]: 8, top: '50%', marginTop: -14, width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.85)', alignItems: 'center', justifyContent: 'center' }}
    >
      {side === 'left' ? <ChevronLeft size={14} color={C.royalDark} /> : <ChevronRight size={14} color={C.royalDark} />}
    </Pressable>
  );
  return (
    <View style={{ flex: 1, backgroundColor: ink(0.05), overflow: 'hidden' }}>
      <CatalogImage image={images[index]} alt={`${name} — view ${index + 1}`} fit="cover" style={{ position: 'absolute', width: '100%', height: '100%' }} />
      {total > 1 && (
        <>
          <Arrow side="left" onPress={() => setIndex((i) => (i - 1 + total) % total)} />
          <Arrow side="right" onPress={() => setIndex((i) => (i + 1) % total)} />
          <View pointerEvents="none" style={{ position: 'absolute', bottom: 10, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 6 }}>
            {images.map((_, i) => (
              <View key={i} style={{ height: 6, width: i === index ? 16 : 6, borderRadius: 3, backgroundColor: i === index ? '#fff' : 'rgba(255,255,255,0.5)' }} />
            ))}
          </View>
        </>
      )}
    </View>
  );
}

export function StepProgress({ total, activeCount }: { total: number; activeCount: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 6, paddingHorizontal: 20, paddingTop: 4, paddingBottom: 8 }}>
      {Array.from({ length: total }).map((_, i) =>
        i < activeCount ? (
          <LinearGradient key={i} colors={['#d4a661', '#e9c98d']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1, height: 4, borderRadius: 2 }} />
        ) : (
          <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: roy(0.08) }} />
        ),
      )}
    </View>
  );
}

const ICONS = { ruler: Ruler, bookmark: BookmarkCheck, calendar: CalendarClock } as const;

export function MeasurementMethodTile({
  option,
  selected,
  onSelect,
  accent = C.gold,
}: {
  option: MeasurementOption;
  selected: boolean;
  onSelect: () => void;
  accent?: string;
}) {
  const Icon = ICONS[option.icon];
  return (
    <Pressable
      onPress={onSelect}
      style={[{ flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 16, borderWidth: 3, backgroundColor: '#fff', paddingHorizontal: 13, paddingVertical: 11 }, ringShadow(selected, accent)]}
    >
      <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: selected ? accent : `${accent}1f`, alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={18} color={selected ? '#fff' : accent} />
      </View>
      <View style={{ flex: 1 }}>
        <Txt style={{ fontSize: 14, fontWeight: '700' }}>{option.title}</Txt>
        <Txt style={{ fontSize: 12, color: ink(0.55), marginTop: 2, lineHeight: 16 }}>{option.description}</Txt>
      </View>
      <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: selected ? accent : ink(0.2), alignItems: 'center', justifyContent: 'center' }}>
        {selected && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: accent }} />}
      </View>
    </Pressable>
  );
}

export function SelectionSummaryRow({
  title,
  valueLabel,
  image,
  icon,
  onEdit,
}: {
  title: string;
  valueLabel: string;
  image?: string;
  icon?: ReactNode;
  onEdit: () => void;
}) {
  return (
    <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12, borderRadius: 16 }}>
      <View style={{ width: 48, height: 48, borderRadius: 12, overflow: 'hidden', backgroundColor: roy(0.05), alignItems: 'center', justifyContent: 'center' }}>
        {image ? <CatalogImage image={image} alt={valueLabel} style={{ width: '100%', height: '100%' }} /> : icon}
      </View>
      <View style={{ flex: 1 }}>
        <Txt style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.5, color: ink(0.45), fontWeight: '600' }}>{title}</Txt>
        <Txt numberOfLines={1} style={{ fontSize: 14, fontWeight: '700' }}>{valueLabel}</Txt>
      </View>
      <Pressable onPress={onEdit} style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: gld(0.3), backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
        <Pencil size={13} color={C.royal} />
      </Pressable>
    </Card>
  );
}

/* ---------------- AI generated look gallery ---------------- */

const ANGLE_LABEL_KEY: Record<GarmentAngle, 'kurtiViewFront' | 'kurtiViewBack' | 'kurtiViewSide'> = {
  front: 'kurtiViewFront',
  back: 'kurtiViewBack',
  side: 'kurtiViewSide',
};

/** Writes an image (data: URL or remote/asset URI) to a local file so it can be shared / saved. */
async function toLocalFile(uri: string, name: string): Promise<string> {
  const dir = FileSystem.cacheDirectory ?? '';
  const dest = `${dir}${name}`;
  const m = uri.match(/^data:(.+?);base64,(.+)$/);
  if (m) {
    await FileSystem.writeAsStringAsync(dest, m[2], { encoding: FileSystem.EncodingType.Base64 });
    return dest;
  }
  if (/^https?:/.test(uri)) {
    const res = await FileSystem.downloadAsync(uri, dest);
    return res.uri;
  }
  return uri;
}

export function GeneratedLookGallery({
  views,
  generating,
  garmentName,
  accent = C.gold,
  onRegenerate,
  onBack,
  backLabel,
  onOrder,
  onAddToCart,
  inCart,
  onViewCart,
  extra,
  disableRegenerate,
}: {
  views: AngleResult[];
  generating: boolean;
  garmentName: string;
  accent?: string;
  onRegenerate: () => void;
  onBack: () => void;
  backLabel: string;
  /** When provided, shows "Order This Design" / "Add to Cart" under the preview. */
  onOrder?: () => void;
  onAddToCart?: () => void;
  inCart?: boolean;
  onViewCart?: () => void;
  /** NEW: rendered under the angle thumbnails (combined design summary, allowance, disclaimer, save / confirm). */
  extra?: ReactNode;
  /** NEW: greys out "Regenerate" (e.g. once the design is confirmed). */
  disableRegenerate?: boolean;
}) {
  const { t } = useLanguage();
  const [activeIndex, setActiveIndex] = useState(0);
  const [shareState, setShareState] = useState<'idle' | 'sharing' | 'done'>('idle');
  const [zoomOpen, setZoomOpen] = useState(false);

  useEffect(() => {
    if (generating && views.length > 0) setActiveIndex(views.length - 1);
  }, [views.length, generating]);

  const active = views[activeIndex] ?? views[0];
  const anyFallback = useMemo(() => views.some((v) => !v.isAiGenerated), [views]);

  if (!active) {
    return (
      <View style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 32 }}>
        <Card style={{ height: 420, borderRadius: 24, alignItems: 'center', justifyContent: 'center', gap: 16 }}>
          <Spinner size={36} width={4} color={accent} track={`${accent}40`} />
          <Txt style={{ fontSize: 14, fontWeight: '600' }}>{t('kurtiDraping')}</Txt>
        </Card>
      </View>
    );
  }

  const fileName = (angle: GarmentAngle) => `${garmentName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${angle}.png`;

  const shareFile = async (v: AngleResult) => {
    if (!v.isAiGenerated) return; // catalogue fallback photos are not shareable
    try {
      const file = await toLocalFile(v.image, fileName(v.angle));
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(file, { dialogTitle: garmentName });
    } catch {
      /* user cancelled or sharing unavailable */
    }
  };

  const handleShare = async () => {
    setShareState('sharing');
    await shareFile(active);
    setShareState('done');
    setTimeout(() => setShareState('idle'), 2500);
  };

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 48 }} showsVerticalScrollIndicator={false}>
      <ZoomableImageModal images={views.map((v) => v.image).filter(Boolean)} startIndex={Math.max(0, views.filter((v) => v.image).findIndex((v) => v === active))} visible={zoomOpen} onClose={() => setZoomOpen(false)} />
      <View style={[{ height: 420, borderRadius: 24, overflow: 'hidden', borderWidth: 2, borderColor: accent, backgroundColor: ink(0.05) }, shadow(14, accent, 0.4)]}>
        <Pressable onPress={() => active.image && setZoomOpen(true)} accessibilityLabel="Zoom image" style={{ position: 'absolute', width: '100%', height: '100%' }}>
          {active.image ? <Image key={active.angle} source={{ uri: active.image }} resizeMode="cover" style={{ position: 'absolute', width: '100%', height: '100%' }} /> : null}
        </Pressable>
        <View pointerEvents="none" style={{ position: 'absolute', top: 14, left: 14, borderRadius: 999, overflow: 'hidden' }}>
          <LinearGradient colors={GOLD_GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingHorizontal: 12, paddingVertical: 6 }}>
            <Txt style={{ fontSize: 10, fontWeight: '800' }}>{active.isAiGenerated ? t('kurtiAiPreview') : t('kurtiCatalogFallback')}</Txt>
          </LinearGradient>
        </View>
        <View pointerEvents="none" style={{ position: 'absolute', top: 14, right: 14, borderRadius: 999, backgroundColor: 'rgba(38,5,48,0.7)', paddingHorizontal: 12, paddingVertical: 6 }}>
          <Txt style={{ fontSize: 10, fontWeight: '700', color: C.ivory, letterSpacing: 0.4 }}>{t(ANGLE_LABEL_KEY[active.angle])}</Txt>
        </View>
        {generating && (
          <View pointerEvents="none" style={{ position: 'absolute', bottom: 14, left: 14, right: 14, borderRadius: 999, backgroundColor: 'rgba(38,5,48,0.7)', paddingHorizontal: 12, paddingVertical: 6 }}>
            <Txt style={{ fontSize: 10, fontWeight: '700', color: C.ivory, textAlign: 'center' }}>{t('kurtiGeneratingMore')}</Txt>
          </View>
        )}
        {!generating && (
          <View pointerEvents="none" style={{ position: 'absolute', bottom: 14, right: 14, borderRadius: 999, backgroundColor: 'rgba(38,5,48,0.7)', paddingHorizontal: 10, paddingVertical: 5 }}>
            <Txt style={{ fontSize: 10, fontWeight: '600', color: C.goldLight }}>Tap to zoom</Txt>
          </View>
        )}
      </View>

      <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
        {GARMENT_ANGLES.map((angle, i) => {
          const v = views[i];
          if (!v) {
            return (
              <View key={angle} style={{ flex: 1, height: 80, borderRadius: 12, backgroundColor: roy(0.05), alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                <Spinner size={16} width={2} color={accent} track={`${accent}40`} />
                <Txt style={{ fontSize: 9, fontWeight: '700', color: ink(0.5) }}>{t(ANGLE_LABEL_KEY[angle])}</Txt>
              </View>
            );
          }
          const on = i === activeIndex;
          return (
            <Pressable
              key={angle}
              onPress={() => setActiveIndex(i)}
              style={[{ flex: 1, height: 80, borderRadius: 12, overflow: 'hidden', opacity: on ? 1 : 0.72, borderWidth: on ? 2.5 : 0, borderColor: accent, backgroundColor: ink(0.05) }, shadow(3, C.royal, 0.2)]}
            >
              {v.image ? <Image source={{ uri: v.image }} resizeMode="cover" style={{ position: 'absolute', width: '100%', height: '100%' }} /> : null}
              <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(38,5,48,0.65)', paddingVertical: 4 }}>
                <Txt style={{ fontSize: 10, fontWeight: '700', color: C.ivory, textAlign: 'center' }}>{t(ANGLE_LABEL_KEY[v.angle])}</Txt>
              </View>
              {on && (
                <View style={{ position: 'absolute', top: 4, right: 4, width: 16, height: 16, borderRadius: 8, backgroundColor: accent, alignItems: 'center', justifyContent: 'center' }}>
                  <Check size={10} color="#fff" />
                </View>
              )}
            </Pressable>
          );
        })}
      </View>

      {anyFallback && <Txt style={{ marginTop: 12, fontSize: 12, lineHeight: 19, color: ink(0.6) }}>{t('kurtiAiFallbackNotice')}</Txt>}

      {extra ? <View style={{ marginTop: 16, gap: 12 }}>{extra}</View> : null}

      <View style={{ alignItems: 'center', marginTop: 20 }}>
        <Pressable
          onPress={handleShare}
          disabled={generating || !active.isAiGenerated || shareState === 'sharing'}
          accessibilityRole="button"
          accessibilityLabel={t('kurtiShare')}
          hitSlop={8}
          style={{
            width: 52,
            height: 52,
            borderRadius: 26,
            borderWidth: 1.5,
            borderColor: C.royal,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: generating || !active.isAiGenerated ? 0.4 : 1,
          }}
        >
          {shareState === 'sharing' ? <Spinner size={18} width={2} color={C.royal} track={`${C.royal}30`} /> : shareState === 'done' ? <Check size={20} color={C.royal} /> : <Share2 size={20} color={C.royal} />}
        </Pressable>
      </View>

      <View style={{ marginTop: 16, gap: 12 }}>
        {onOrder && (
          <Button fullWidth disabled={generating} onPress={onOrder}>
            <Txt style={{ fontSize: 15, fontWeight: '700' }}>{t('customOrderThis')}</Txt>
          </Button>
        )}
        {onAddToCart && (
          <Button variant="outline" fullWidth disabled={generating} onPress={inCart ? onViewCart : onAddToCart}>
            <ShoppingCart size={15} color={C.royal} />
            <Txt style={{ color: C.royal, fontSize: 15, fontWeight: '500' }}>{inCart ? t('customInCartView') : t('customAddToCart')}</Txt>
          </Button>
        )}
        <Button variant="outline" fullWidth disabled={generating || disableRegenerate} onPress={onRegenerate}>
          <RefreshCw size={15} color={C.royal} />
          <Txt style={{ color: C.royal, fontSize: 15, fontWeight: '500' }}>{t('kurtiRegenerate')}</Txt>
        </Button>
        <Button variant="outline" fullWidth onPress={onBack}>
          <ArrowLeft size={15} color={C.royal} />
          <Txt style={{ color: C.royal, fontSize: 15, fontWeight: '500' }}>{backLabel}</Txt>
        </Button>
      </View>
    </ScrollView>
  );
}