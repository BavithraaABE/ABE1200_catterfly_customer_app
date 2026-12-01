// LOCATION: src/pages/Designs.tsx   (REPLACE the existing file)
// CHANGE: sort sheet now also has New Arrivals, Best Selling and Latest Offers.
// CHANGE (catalogue 3.1): product cards now also show the product name beside the Material ID, fabric category + colour + design details, and live stock availability (from the central MaterialContext).
// CHANGE: catalogue Chudi cards show their material ID (e.g. CF-MC-01) instead of the descriptive name.
// (earlier) royal-purple + gold "posh" redesign (purple header, rail & sort pill, gold-framed cards, butterflies). All logic unchanged.
// Myntra-style catalogue: left category rail, round sub-category chips, 2-column product cards
// (heart, rating, brand, MRP / price / % OFF, "+" button) and a floating SORT | FILTER pill.
// Everything that was on the old page is kept: search, filters (+ badge), camera upload,
// Custom Kurti / Custom Blouse / Custom Chudi hero cards, "N designs / Clear filters" row, empty state.
import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Camera, Check, Heart, Plus, Search, ShoppingBag, SlidersHorizontal, Star, ArrowUpDown, LayoutGrid, X } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { AppShell } from '../components/layout';
import { CatalogImage, ProtectedImage } from '../components/catalog';
import { DesignFilterSheet } from '../components/DesignFilterSheet';
import { ButterflyScatter, RoyalButterfly, type ButterflySpot } from '../components/decor';
import { categories } from '../data/designs';
import { blouseWorkTypes } from '../data/customize';
import { useCatalogue } from '../contexts/CatalogueContext';
import { useCart } from '../contexts/CartContext';
import { useWishlist } from '../contexts/WishlistContext';
import { useMaterials } from '../contexts/MaterialContext';
import { colorById } from '../data/colors';
import { availabilityOf, isSelectable } from '../lib/materialCatalogue';
import { useLanguage } from '../contexts/LanguageContext';
import { resolveCatalogImage } from '../lib/catalogImages';
import { useNavigate, useSearchParams } from '../nav/router';
import { designLabel } from '../lib/designLabel';
import { C, GOLD_GRADIENT, gld, ink, roy, shadow } from '../theme';
import { Sheet, Txt } from '../ui';
import type { Design } from '../types';

const INK = C.royalDark;
const LAVENDER = '#f8f1fb';

/** Faint butterflies fluttering over the product pane. */
const PANE_BUTTERFLIES: ButterflySpot[] = [
  { top: '8%', right: 6, size: 22, tone: 'gold', tilt: 16, opacity: 0.55 },
  { top: '30%', left: 2, size: 26, tone: 'purple', tilt: -16, opacity: 0.35 },
  { top: '52%', right: 4, size: 24, tone: 'blush', tilt: 20, opacity: 0.5 },
  { top: '74%', left: 4, size: 22, tone: 'gold', tilt: -10, opacity: 0.5 },
  { top: '90%', right: 10, size: 26, tone: 'purple', tilt: 12, opacity: 0.35 },
];

/* ------------------------------------------------------------------ */
/* Sorting                                                            */
/* ------------------------------------------------------------------ */
type SortKey = 'recommended' | 'newest' | 'priceLow' | 'priceHigh' | 'bestSelling' | 'offers' | 'rating' | 'discount';
const SORTS: { key: SortKey; label: string }[] = [
  { key: 'recommended', label: 'Recommended' },
  { key: 'newest', label: 'New Arrivals' },
  { key: 'priceLow', label: 'Price: Low to High' },
  { key: 'priceHigh', label: 'Price: High to Low' },
  { key: 'bestSelling', label: 'Best Selling' },
  { key: 'offers', label: 'Latest Offers' },
  { key: 'rating', label: 'Customer Rating' },
  { key: 'discount', label: 'Better Discount' },
];
const pctOff = (d: Design) => (d.mrp && d.mrp > d.price ? Math.round(((d.mrp - d.price) / d.mrp) * 100) : 0);
// "Newest" = addedAt when the design has one, otherwise the number in its id (d42 is newer than d7).
const addedKey = (d: Design) => d.addedAt ?? parseInt(d.id.replace(/\D/g, ''), 10) ?? 0;
// "Best selling" = soldCount when known, otherwise trending designs first, then by rating.
const sellKey = (d: Design) => (d.soldCount ?? 0) * 1000 + (d.trending ? 100 : 0) + (d.rating ?? 0);
function sortDesigns(list: Design[], key: SortKey): Design[] {
  const a = [...list]; // Array.sort is stable, so ties keep the catalogue order
  if (key === 'newest') a.sort((x, y) => (addedKey(y) || 0) - (addedKey(x) || 0));
  else if (key === 'bestSelling') a.sort((x, y) => sellKey(y) - sellKey(x));
  else if (key === 'offers') a.sort((x, y) => pctOff(y) - pctOff(x) || (addedKey(y) || 0) - (addedKey(x) || 0));
  else if (key === 'priceLow') a.sort((x, y) => x.price - y.price);
  else if (key === 'priceHigh') a.sort((x, y) => y.price - x.price);
  else if (key === 'rating') a.sort((x, y) => (y.rating ?? 0) - (x.rating ?? 0));
  else if (key === 'discount') a.sort((x, y) => pctOff(y) - pctOff(x));
  return a;
}

/* ------------------------------------------------------------------ */
/* Sub-categories (round chips) — built from the products that exist   */
/* ------------------------------------------------------------------ */
export interface SubOption { id: string; label: string; image?: string }
export function subOptionsFor(category: string, all: Design[]): SubOption[] {
  if (category === 'For You' || category === 'All') return [];
  const inCat = all.filter((d) => d.category === category);
  const bucket = (d: Design) => (category === 'Chudi' ? (d.fabricType ? [d.fabricType] : []) : d.style ?? []);
  const seen = new Map<string, { n: number; image?: string }>();
  inCat.forEach((d) =>
    bucket(d).forEach((k) => {
      const cur = seen.get(k);
      seen.set(k, { n: (cur?.n ?? 0) + 1, image: cur?.image ?? d.images?.full });
    }),
  );
  const opts = Array.from(seen.entries())
    .sort((a, b) => b[1].n - a[1].n || a[0].localeCompare(b[0]))
    .slice(0, 8)
    .map(([id, v]) => ({ id, label: id, image: v.image }));
  return opts.length > 1 ? opts : [];
}
export const matchesSub = (d: Design, category: string, sub: string) =>
  category === 'Chudi' ? d.fabricType === sub : (d.style ?? []).includes(sub);

/* ------------------------------------------------------------------ */
/* Small pieces                                                       */
/* ------------------------------------------------------------------ */
function HeaderIcon({ icon: Icon, count, onPress, label }: { icon: any; count?: number; onPress: () => void; label: string }) {
  return (
    <Pressable onPress={onPress} accessibilityLabel={label} hitSlop={6} style={{ width: 36, height: 38, alignItems: 'center', justifyContent: 'center' }}>
      <Icon size={20} color={C.goldLight} strokeWidth={1.5} />
      {!!count && count > 0 && (
        <View style={{ position: 'absolute', top: 3, right: 1, minWidth: 14, height: 14, borderRadius: 7, paddingHorizontal: 3, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center' }}>
          <Txt style={{ fontSize: 8.5, color: C.royalDark, fontWeight: '800' }}>{count}</Txt>
        </View>
      )}
    </Pressable>
  );
}

function RailItem({ label, image, active, onPress }: { label: string; image?: string; active: boolean; onPress: () => void }) {
  const src = resolveCatalogImage(image);
  return (
    <Pressable onPress={onPress} style={{ alignItems: 'center', paddingVertical: 14, paddingHorizontal: 4, backgroundColor: active ? 'rgba(233,201,141,0.14)' : 'transparent' }}>
      {active && <View style={{ position: 'absolute', left: 0, top: 18, bottom: 18, width: 3, borderTopRightRadius: 3, borderBottomRightRadius: 3, backgroundColor: C.gold }} />}
      <View style={[{ width: 50, height: 50, borderRadius: 25, padding: 2, borderWidth: 1.5, borderColor: active ? C.gold : gld(0.3), alignItems: 'center', justifyContent: 'center' }]}>
        <View style={{ width: '100%', height: '100%', borderRadius: 23, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.08)', opacity: active ? 1 : 0.85 }}>
          {src ? <ProtectedImage source={src} resizeMode="cover" style={{ width: '100%', height: '100%' }} /> : null}
        </View>
      </View>
      <Txt numberOfLines={2} style={{ fontSize: 10.5, marginTop: 6, textAlign: 'center', fontWeight: active ? '600' : '400', color: active ? C.goldLight : 'rgba(255,255,255,0.72)', letterSpacing: 0.2, lineHeight: 13 }}>{label}</Txt>
    </Pressable>
  );
}

export function SubChip({ label, image, active, onPress }: { label: string; image?: string; active: boolean; onPress: () => void }) {
  const src = resolveCatalogImage(image);
  return (
    <Pressable onPress={onPress} style={{ width: 62, alignItems: 'center' }}>
      <View style={{ width: 52, height: 52, borderRadius: 26, padding: 2, borderWidth: 1.5, borderColor: active ? C.gold : gld(0.35), alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: '100%', height: '100%', borderRadius: 24, overflow: 'hidden', backgroundColor: active ? C.royal : roy(0.06), alignItems: 'center', justifyContent: 'center' }}>
          {src ? <ProtectedImage source={src} resizeMode="cover" style={{ width: '100%', height: '100%' }} /> : <LayoutGrid size={18} color={active ? C.goldLight : C.royal} strokeWidth={1.5} />}
        </View>
      </View>
      <Txt numberOfLines={1} style={{ fontSize: 10.5, marginTop: 6, fontWeight: active ? '600' : '400', color: active ? C.royal : ink(0.6) }}>{label}</Txt>
    </Pressable>
  );
}

type StockState = 'in' | 'low' | 'out' | null;
const slugify = (v: string) => v.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const STOCK_UI = {
  in: { label: 'In Stock', color: C.emerald },
  low: { label: 'Few left', color: '#d97706' },
  out: { label: 'Out of Stock', color: C.red },
} as const;

export function ProductCard({ design, onOpen }: { design: Design; onOpen: () => void }) {
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { materials, status: materialStatus } = useMaterials();
  // Stock comes from the one central Material Catalogue (same list Shop Materials / Shop & Stitch use), matched by fabric family.
  let stock: StockState = null;
  if (materialStatus === 'ready' && design.category === 'Chudi' && !design.isCustom && design.fabricType) {
    const variants = materials.filter((m) => m.fabricId === slugify(design.fabricType as string));
    if (variants.length > 0) {
      const sel = variants.filter(isSelectable);
      stock = sel.length === 0 ? 'out' : sel.every((m) => availabilityOf(m) === 'low_stock') ? 'low' : 'in';
    }
  }
  const colours = (design.colorIds ?? []).map((id) => colorById(id)).filter(Boolean) as { id: string; name: string; hex: string }[];
  const detailTags = design.tags.filter((t) => t !== design.fabricType).slice(0, 2);
  const infoLine = [design.fabricType ?? design.category, colours[0]?.name, ...detailTags].filter(Boolean).join(' · ');
  const saved = isWishlisted(design.id);
  const src = design.images?.full ? resolveCatalogImage(design.images.full) : undefined;
  const off = pctOff(design);
  const badge = design.trending ? 'TRENDING' : design.aiPick ? 'AI PICK' : null;
  return (
    <Pressable onPress={onOpen}>
      <View style={[{ aspectRatio: 0.74, borderRadius: 16, backgroundColor: '#fff', borderWidth: 1.2, borderColor: gld(0.7) }, shadow(5, C.royal, 0.2)]}>
        <View style={{ position: 'absolute', width: '100%', height: '100%', borderRadius: 15, overflow: 'hidden', backgroundColor: roy(0.06) }}>
          {design.customImageUri ? (
            <ProtectedImage source={{ uri: design.customImageUri }} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
          ) : src ? (
            <ProtectedImage source={src} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
          ) : null}
          <LinearGradient pointerEvents="none" colors={['transparent', 'rgba(38,5,48,0.38)']} locations={[0.55, 1]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, top: 0 }} />
          {stock === 'out' && <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, top: 0, backgroundColor: 'rgba(255,255,255,0.45)' }} />}
        </View>

        {badge && (
          <View style={{ position: 'absolute', top: 8, left: 8, borderRadius: 4, backgroundColor: 'rgba(38,5,48,0.82)', borderWidth: 0.8, borderColor: gld(0.7), paddingHorizontal: 6, paddingVertical: 2 }}>
            <Txt numberOfLines={1} style={{ fontSize: 8.5, fontWeight: '700', letterSpacing: 0.8, color: C.goldLight }}>{badge}</Txt>
          </View>
        )}

        <Pressable
          onPress={() => toggleWishlist(design)}
          hitSlop={8}
          accessibilityLabel={saved ? 'Remove from wishlist' : 'Add to wishlist'}
          style={{ position: 'absolute', top: 7, right: 7, width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.9)', alignItems: 'center', justifyContent: 'center' }}
        >
          <Heart size={15} color={saved ? C.blush : ink(0.6)} fill={saved ? C.blush : 'transparent'} strokeWidth={1.6} />
        </Pressable>

        {off > 0 && (
          <View style={{ position: 'absolute', left: 8, bottom: 8, borderRadius: 4, overflow: 'hidden' }}>
            <LinearGradient colors={GOLD_GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingHorizontal: 6, paddingVertical: 2 }}>
              <Txt numberOfLines={1} style={{ fontSize: 9, fontWeight: '800', letterSpacing: 0.3, color: C.royalDark }}>{off}% OFF</Txt>
            </LinearGradient>
          </View>
        )}

        <Pressable
          onPress={onOpen}
          hitSlop={6}
          accessibilityLabel="View design"
          style={{ position: 'absolute', right: 7, bottom: 7, width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.92)', borderWidth: 1, borderColor: C.gold, alignItems: 'center', justifyContent: 'center' }}
        >
          <Plus size={16} color={C.goldDark} strokeWidth={2} />
        </Pressable>
      </View>

      <View style={{ paddingHorizontal: 4, paddingTop: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Txt numberOfLines={1} style={{ flex: 1, fontSize: 9.5, fontWeight: '600', letterSpacing: 1.4, color: C.goldDark }}>{(design.brand ?? 'Catterfly').toUpperCase()}</Txt>
          {design.rating ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
              <Star size={10} color={C.gold} fill={C.gold} />
              <Txt style={{ fontSize: 10.5, fontWeight: '600', color: ink(0.7) }}>{design.rating}</Txt>
            </View>
          ) : null}
        </View>
        <Txt numberOfLines={1} style={{ fontSize: 12.5, fontWeight: '700', color: INK, marginTop: 3 }}>{designLabel(design)}</Txt>
        {designLabel(design) !== design.name && <Txt numberOfLines={1} style={{ fontSize: 10.5, color: ink(0.65), marginTop: 1 }}>{design.name}</Txt>}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 }}>
          {colours.slice(0, 3).map((c) => <View key={c.id} style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: c.hex, borderWidth: 0.8, borderColor: ink(0.25) }} />)}
          <Txt numberOfLines={1} style={{ flex: 1, fontSize: 9.5, color: ink(0.55) }}>{infoLine}</Txt>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: 4 }}>
          <Txt style={{ fontSize: 13.5, fontWeight: '700', color: C.royal }}>₹{design.price.toLocaleString('en-IN')}</Txt>
          {design.mrp && design.mrp > design.price ? (
            <Txt style={{ fontSize: 10.5, color: ink(0.38), textDecorationLine: 'line-through' }}>₹{design.mrp.toLocaleString('en-IN')}</Txt>
          ) : null}
        </View>
        {stock && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: STOCK_UI[stock].color }} />
            <Txt style={{ fontSize: 9.5, fontWeight: '600', color: STOCK_UI[stock].color }}>{STOCK_UI[stock].label}</Txt>
          </View>
        )}
      </View>
    </Pressable>
  );
}

function CustomHeroCard({ label, title, description, image, gems }: { label: string; title: string; description: string; image: string; gems?: string[] }) {
  const { t } = useLanguage();
  return (
    <View style={[{ borderRadius: 18, overflow: 'hidden', borderWidth: 1.4, borderColor: gld(0.85), aspectRatio: 1.25 }, shadow(10, C.royalDark, 0.25)]}>
      <CatalogImage image={image} alt={title} fit="cover" style={{ position: 'absolute', width: '100%', height: '100%' }} />
      <LinearGradient colors={['rgba(38,5,48,0.88)', 'rgba(38,5,48,0.15)', 'transparent']} locations={[0, 0.55, 1]} start={{ x: 0.5, y: 1 }} end={{ x: 0.5, y: 0 }} style={{ position: 'absolute', width: '100%', height: '100%' }} />
      <View style={{ position: 'absolute', top: 8, right: 10 }}><RoyalButterfly size={30} tone="gold" /></View>
      <View style={{ position: 'absolute', top: 10, left: 10, borderRadius: 999, overflow: 'hidden' }}>
        <LinearGradient colors={GOLD_GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingHorizontal: 9, paddingVertical: 4 }}>
          <Txt style={{ fontSize: 9.5, fontWeight: '800', letterSpacing: 0.5 }}>{label}</Txt>
        </LinearGradient>
      </View>
      <View style={{ position: 'absolute', left: 14, right: 14, bottom: 14 }}>
        <Txt display style={{ color: '#fff', fontSize: 17, fontWeight: '800' }}>{title}</Txt>
        <Txt numberOfLines={2} style={{ color: 'rgba(255,255,255,0.85)', fontSize: 11, marginTop: 4, lineHeight: 16 }}>{description}</Txt>
        {gems && (
          <View style={{ flexDirection: 'row', gap: 5, marginTop: 8 }}>
            {gems.map((g, i) => (
              <View key={i} style={{ width: 9, height: 9, borderRadius: 5, borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)', backgroundColor: g }} />
            ))}
          </View>
        )}
        <View style={{ marginTop: 10, alignSelf: 'flex-start', borderRadius: 999, overflow: 'hidden' }}>
          <LinearGradient colors={GOLD_GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 13, paddingVertical: 8 }}>
            <Txt style={{ fontSize: 12, fontWeight: '800' }}>{t('startCustomizing')}</Txt>
            <ArrowRight size={13} color={C.royalDark} />
          </LinearGradient>
        </View>
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                               */
/* ------------------------------------------------------------------ */
export default function Designs() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { designs, query, setQuery, activeCategory, setActiveCategory, filtered, activeFilterCount, clearFilters } = useCatalogue();
  const { wishlistCount } = useWishlist();
  const { cartCount } = useCart();
  const { t } = useLanguage();
  const [filterOpen, setFilterOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [sort, setSort] = useState<SortKey>('recommended');
  const [sub, setSub] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const cat = params.get('cat');
    if (cat) setActiveCategory(cat as typeof activeCategory);
    const q = params.get('q');
    if (q) {
      setQuery(q);
      setSearchOpen(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const railItems = useMemo(
    () => [
      { id: 'For You', label: t('designsForYou'), image: 'catterfly_mark.png' },
      ...categories.map((c) => ({ id: c as string, label: c as string, image: designs.find((d) => d.category === c)?.images?.full })),
    ],
    [designs, t],
  );

  const subOptions = useMemo(() => subOptionsFor(activeCategory, designs), [activeCategory, designs]);
  const subImage = (id: string) => subOptions.find((o) => o.id === id)?.image;

  const visible = useMemo(() => {
    const bySub = sub && subOptions.some((o) => o.id === sub) ? filtered.filter((d) => matchesSub(d, activeCategory, sub)) : filtered;
    return sortDesigns(bySub, sort);
  }, [filtered, sub, subOptions, activeCategory, sort]);

  const pickCategory = (id: string) => {
    setActiveCategory(id as typeof activeCategory);
    setSub(null);
  };

  const hasQuery = query.trim() !== '';

  return (
    <AppShell scroll={false} header={null} bg={C.royalDark} statusBar="light">
      {/* Royal purple top bar */}
      <View style={{ backgroundColor: C.royalDark }}>
        <LinearGradient pointerEvents="none" colors={[C.royalDark, C.royal, C.royalLight]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        <ButterflyScatter items={[{ top: 5, right: 150, size: 18, tone: 'gold', tilt: 14, opacity: 0.8 }, { top: 30, right: 92, size: 13, tone: 'blush', tilt: -14, opacity: 0.7 }]} />
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingTop: 6, paddingBottom: 10 }}>
          <HeaderIcon icon={ArrowLeft} label="Back" onPress={() => navigate(-1)} />
          <View style={{ flex: 1, marginLeft: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
              <RoyalButterfly size={22} tone="gold" />
              <Txt display style={{ fontSize: 21, fontWeight: '600', color: C.goldLight, letterSpacing: 0.8 }}>{t('designsTitle')}</Txt>
            </View>
            <Txt style={{ fontSize: 8.5, letterSpacing: 2.2, color: 'rgba(233,201,141,0.7)', marginLeft: 29, marginTop: -1 }}>THE CATTERFLY COLLECTION</Txt>
          </View>
          <HeaderIcon icon={Camera} label="Upload reference" onPress={() => navigate('/design-upload')} />
          <HeaderIcon icon={searchOpen ? X : Search} label="Search" onPress={() => setSearchOpen((o) => !o)} />
          <HeaderIcon icon={Heart} count={wishlistCount} label="Wishlist" onPress={() => navigate('/wishlist')} />
          <HeaderIcon icon={ShoppingBag} count={cartCount} label="Cart" onPress={() => navigate('/cart')} />
        </View>

        {(searchOpen || hasQuery) && (
          <View style={{ paddingHorizontal: 14, paddingBottom: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: gld(0.6), paddingHorizontal: 16, paddingVertical: 9 }}>
              <Search size={15} color={C.goldLight} />
              <TextInput autoFocus={searchOpen && !hasQuery} value={query} onChangeText={setQuery} placeholder={t('designsSearchPlaceholder')} placeholderTextColor="rgba(255,255,255,0.45)" style={{ flex: 1, fontSize: 14, color: '#fff', padding: 0 }} />
              {hasQuery && (
                <Pressable onPress={() => setQuery('')} hitSlop={8}>
                  <X size={14} color={C.goldLight} />
                </Pressable>
              )}
            </View>
          </View>
        )}
      </View>

      <View style={{ flex: 1, flexDirection: 'row', borderTopWidth: 1.5, borderTopColor: C.gold }}>
        {/* Left category rail */}
        {/* fixed-width wrapper: a bare ScrollView grows to fill the row (that was the oversized rail) */}
        <View style={{ width: 78, flexGrow: 0, flexShrink: 0, backgroundColor: C.royal, borderRightWidth: 1, borderRightColor: gld(0.5) }}>
          <LinearGradient pointerEvents="none" colors={[C.royal, C.royalDark]} style={StyleSheet.absoluteFill} />
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 4, paddingBottom: 90 }}>
            {railItems.map((r) => (
              <RailItem key={r.id} label={r.label} image={r.image} active={activeCategory === r.id} onPress={() => pickCategory(r.id)} />
            ))}
          </ScrollView>
        </View>

        {/* Right pane */}
        <View style={{ flex: 1, minWidth: 0, backgroundColor: LAVENDER }}>
          <LinearGradient pointerEvents="none" colors={['#fdf6ec', LAVENDER, '#f3e8f7']} style={StyleSheet.absoluteFill} />
          <ButterflyScatter items={PANE_BUTTERFLIES} />
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 10, paddingTop: 14, paddingBottom: 110 }}>
            <View style={{ alignItems: 'center', marginBottom: 14 }}>
              <Txt style={{ fontSize: 8.5, fontWeight: '700', letterSpacing: 2.2, color: C.goldDark }}>{activeCategory === 'For You' ? 'HANDPICKED FOR YOU' : activeCategory.toUpperCase()}</Txt>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 5 }}>
                <View style={{ width: 34, height: 1, backgroundColor: gld(0.7) }} />
                <RoyalButterfly size={18} tone="purple" />
                <View style={{ width: 34, height: 1, backgroundColor: gld(0.7) }} />
              </View>
            </View>

            {subOptions.length > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 4, paddingBottom: 16 }}>
                <SubChip label="All" active={sub === null} onPress={() => setSub(null)} image={undefined} />
                {subOptions.map((o) => (
                  <SubChip key={o.id} label={o.label} image={subImage(o.id)} active={sub === o.id} onPress={() => setSub(sub === o.id ? null : o.id)} />
                ))}
              </ScrollView>
            )}

            {activeCategory === 'Kurti' && (
              <Pressable onPress={() => navigate('/customize/kurti')} style={{ marginBottom: 16 }}>
                <CustomHeroCard label={t('customFullyCustom')} title={t('customKurtiTitle')} description={t('customKurtiDesc')} image="custom_kuthi.png" />
              </Pressable>
            )}
            {activeCategory === 'Blouse' && (
              <Pressable onPress={() => navigate('/customize/blouse')} style={{ marginBottom: 16 }}>
                <CustomHeroCard label={t('customFullyCustom')} title={t('customBlouseTitle')} description={t('customBlouseDesc')} image="custom_blouse.png" gems={blouseWorkTypes.map((w) => w.gemColor)} />
              </Pressable>
            )}
            {activeCategory === 'Chudi' && (
              <Pressable onPress={() => navigate('/customize/chudi')} style={{ marginBottom: 16 }}>
                <CustomHeroCard
                  label="MADE JUST FOR YOU"
                  title="Start Customising Your Chudi"
                  description="Choose your pattern, neckline, back neck, sleeves and pant. Add your measurements and preview your look."
                  image="custom_kuthi.png"
                />
              </Pressable>
            )}

            {(activeFilterCount > 0 || hasQuery || sub !== null) && (
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <Txt style={{ fontSize: 12, color: ink(0.55) }}>{visible.length} design{visible.length === 1 ? '' : 's'}</Txt>
                {activeFilterCount > 0 && (
                  <Pressable onPress={clearFilters} hitSlop={8}>
                    <Txt style={{ fontSize: 12, fontWeight: '600', color: C.goldDark }}>Clear filters</Txt>
                  </Pressable>
                )}
              </View>
            )}

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 }}>
              {visible.map((d) => (
                <View key={d.id} style={{ width: '50%', paddingHorizontal: 5, marginBottom: 20 }}>
                  <ProductCard design={d} onOpen={() => navigate(`/designs/${d.id}`)} />
                </View>
              ))}
            </View>
            {visible.length === 0 && <Txt style={{ textAlign: 'center', color: ink(0.4), fontSize: 14, paddingVertical: 40 }}>{t('designsNoMatch')}</Txt>}
          </ScrollView>

          {/* Floating SORT | FILTER pill */}
          <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 14, alignItems: 'center' }}>
            <View style={[{ flexDirection: 'row', alignItems: 'center', backgroundColor: C.royal, borderRadius: 999, borderWidth: 1.2, borderColor: C.gold, paddingVertical: 10, paddingHorizontal: 6 }, shadow(10, C.royalDark, 0.4)]}>
              <Pressable onPress={() => setSortOpen(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16 }}>
                <ArrowUpDown size={15} color={C.goldLight} strokeWidth={1.8} />
                <Txt style={{ fontSize: 11, fontWeight: '600', letterSpacing: 1.2, color: C.goldLight }}>SORT</Txt>
              </Pressable>
              <RoyalButterfly size={16} tone="gold" />
              <Pressable onPress={() => setFilterOpen(true)} accessibilityLabel="Filters" style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16 }}>
                <SlidersHorizontal size={15} color={C.goldLight} strokeWidth={1.8} />
                <Txt style={{ fontSize: 11, fontWeight: '600', letterSpacing: 1.2, color: C.goldLight }}>FILTER</Txt>
                {activeFilterCount > 0 && <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: C.goldLight }} />}
              </Pressable>
            </View>
          </View>
        </View>
      </View>

      <Sheet visible={sortOpen} onClose={() => setSortOpen(false)}>
        <Txt display style={{ fontSize: 16, fontWeight: '600', marginBottom: 8 }}>Sort by</Txt>
        {SORTS.map((s) => (
          <Pressable key={s.key} onPress={() => { setSort(s.key); setSortOpen(false); }} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: ink(0.06) }}>
            <Txt style={{ fontSize: 14, fontWeight: sort === s.key ? '700' : '400', color: sort === s.key ? C.royal : C.royalDark }}>{s.label}</Txt>
            {sort === s.key && <Check size={18} color={C.goldDark} />}
          </Pressable>
        ))}
      </Sheet>

      {filterOpen && <DesignFilterSheet onClose={() => setFilterOpen(false)} resultCount={visible.length} />}
    </AppShell>
  );
}