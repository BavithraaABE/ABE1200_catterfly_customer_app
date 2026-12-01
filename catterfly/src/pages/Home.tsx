// LOCATION: src/pages/Home.tsx   (REPLACE the existing file)
// CHANGE: Start Customising poster -> butterfly popup; Blouse -> /customize/blouse, Chudi -> /customize/chudi (straight into the flow).
// CHANGE: removed the inline "Chudi Materials" grid and "Chudi Designs" grid from Home; both now live inside Shop Materials (src/pages/Materials.tsx).
import React, { useEffect, useRef, useState } from 'react';
import { Dimensions, Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Bell, ChevronRight, Heart, MapPin, Search, ShoppingBag, ShoppingCart, Sparkles, Scissors, Menu, ArrowRight, Gift, Ruler, Palette, Package, Layers, Star, Crown, Quote, Check, X } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { AppShell, SideDrawer } from '../components/layout';
import { CatalogImage, ProtectedImage } from '../components/catalog';
import { ButterflyDivider, ButterflyScatter, HOME_BUTTERFLIES, RoyalButterfly } from '../components/decor';
import { Txt } from '../ui';
import { useNavigate } from '../nav/router';
import { designLabel } from '../lib/designLabel';
import { useUser } from '../contexts/UserContext';
import { useCatalogue } from '../contexts/CatalogueContext';
import { useNotifications } from '../contexts/NotificationContext';
import { useWishlist } from '../contexts/WishlistContext';
import { useCart } from '../contexts/CartContext';
import { useMaterials } from '../contexts/MaterialContext';
import { fabricCatalogue } from '../data/customize';
import { resolveCatalogImage } from '../lib/catalogImages';
import type { Design } from '../types';
import { C, gld, ink, roy, shadow } from '../theme';
import { useTx, useLanguage } from '../contexts/LanguageContext';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const HORIZONTAL = 18;
const BANNER_WIDTH = SCREEN_WIDTH - HORIZONTAL * 2;

/** The three promo posters (assets/images/banners). Each poster already carries its own headline + button. */
const banners = [
  { id: '01', image: require('../../assets/images/banners/home-banner-1.jpg'), action: 'designs', label: 'Explore CATTERFLY' },
  { id: '02', image: require('../../assets/images/banners/home-banner-2.jpg'), action: 'customise', label: 'Start Customising' },
  { id: '03', image: require('../../assets/images/banners/home-banner-3.jpg'), action: 'materials', label: 'Shop Materials' },
];
const BANNER_HEIGHT = Math.round(BANNER_WIDTH / 2); // posters are 2:1
const BANNER_STEP = BANNER_WIDTH + 12;

function RoundAction({ icon: Icon, count, onPress, label }: { icon: any; count?: number; onPress: () => void; label: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={{ width: 39, height: 39, borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: roy(0.09), alignItems: 'center', justifyContent: 'center' }}>
      <Icon size={18} color={C.royal} strokeWidth={1.8} />
      {!!count && count > 0 && <View style={{ position: 'absolute', top: -4, right: -3, minWidth: 16, height: 16, borderRadius: 9, paddingHorizontal: 3, backgroundColor: C.blush, alignItems: 'center', justifyContent: 'center' }}><Txt style={{ color: '#fff', fontSize: 9, fontWeight: '700' }}>{count > 99 ? '99+' : count}</Txt></View>}
    </Pressable>
  );
}

function PromoBanner({ item, onPress }: { item: typeof banners[number]; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={item.label} onPress={onPress} style={{ width: BANNER_WIDTH, height: BANNER_HEIGHT, borderRadius: 22, backgroundColor: C.royalDark, ...shadow(10, C.royal, 0.28) }}>
      <View style={{ flex: 1, borderRadius: 22, overflow: 'hidden' }}>
        <ProtectedImage source={item.image} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
        {/* subtle gold frame + top sheen for a jewel-box finish */}
        <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0.10)', 'transparent']} locations={[0, 0.4]} style={StyleSheet.absoluteFill} />
        <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 22, borderWidth: 1.2, borderColor: gld(0.75) }} />
      </View>
    </Pressable>
  );
}


/* ------------------------------------------------------------------ */
/* New content sections                                                */
/* ------------------------------------------------------------------ */
const CARD_W = Math.floor((SCREEN_WIDTH - HORIZONTAL * 2 - 20) / 3);

function SectionHead({ title, onViewAll }: { title: string; onViewAll?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: HORIZONTAL, marginTop: 26, marginBottom: 12 }}>
      <Txt display style={{ color: C.royal, fontSize: 19, fontWeight: '700' }}>{title}</Txt>
      {onViewAll && (
        <Pressable onPress={onViewAll} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
          <Txt style={{ color: C.goldDark, fontSize: 11, fontWeight: '700' }}>View All</Txt>
          <ChevronRight size={13} color={C.goldDark} />
        </Pressable>
      )}
    </View>
  );
}

function DesignCard({ d, onPress }: { d: Design; onPress: () => void }) {
  const src = d.images?.full ? resolveCatalogImage(d.images.full) : undefined;
  return (
    <Pressable onPress={onPress} style={{ width: CARD_W }}>
      <View style={{ width: CARD_W, height: CARD_W * 1.1, borderRadius: 14, overflow: 'hidden', backgroundColor: roy(0.06), borderWidth: 1, borderColor: gld(0.6), ...shadow(3, C.royal, 0.12) }}>
        {src ? <ProtectedImage source={src} resizeMode="cover" style={{ width: '100%', height: '100%' }} /> : null}
      </View>
      <Txt numberOfLines={1} style={{ color: C.royalDark, fontSize: 11.5, fontWeight: '600', marginTop: 7 }}>{designLabel(d)}</Txt>
      <Txt numberOfLines={1} style={{ color: ink(0.5), fontSize: 9, marginTop: 1 }}>{d.fabricType ?? d.category}</Txt>
      <Txt style={{ color: C.royal, fontSize: 13, fontWeight: '700', marginTop: 3 }}>₹{d.price.toLocaleString('en-IN')}</Txt>
    </Pressable>
  );
}

/** Row of Chudi designs; the cards and "View All" all open Designs > Chudi. */
function ChudiRow({ title, list, onOpen }: { title: string; list: Design[]; onOpen: () => void }) {
  if (list.length === 0) return null;
  return (
    <View>
      <SectionHead title={title} onViewAll={onOpen} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: HORIZONTAL, gap: 10 }}>
        {list.map((d) => <DesignCard key={d.id} d={d} onPress={onOpen} />)}
      </ScrollView>
    </View>
  );
}

const FABRIC_ORDER = ['cotton', 'linen', 'chanderi', 'raw-silk', 'georgette', 'crepe', 'khadi', 'organza'];
const COLLECTIONS = [
  { title: 'Everyday\nElegance', cat: 'Chudi' },
  { title: 'Office\nWear', cat: 'Kurti' },
  { title: 'Wedding\nEdit', cat: 'Bridal' },
];
/** Blouse neckline + sleeve designs (images already bundled). */
const INSPIRATION = [
  { label: 'Boat\nNeck', image: 'Boat Neck 1.png' },
  { label: 'V\nNeck', image: 'V neck 1.png' },
  { label: 'Square\nNeck', image: 'Square Neck1.png' },
  { label: 'Key Hole\nNeck', image: 'Key hole neck1.png' },
  { label: 'Wave\nNeck', image: 'Wave Neck 2.png' },
  { label: 'Half Sleeve\nPetal Cuff', image: 'Sleeve_1.png' },
  { label: 'Half Sleeve\nCurved Slit', image: 'Sleeve_2.png' },
  { label: '3/4th Sleeve\nLace Placket', image: 'Sleeve_3.png' },
];
const STEPS = [
  { icon: Layers, label: 'Choose\nMaterial' },
  { icon: Ruler, label: 'Select\nMeasurements' },
  { icon: Palette, label: 'Customise\nDesign' },
  { icon: Package, label: 'Stitch &\nDeliver' },
];

/** Festive Collections (opens Designs filtered by the "Festive" occasion via search). */
const FESTIVE = [
  { title: 'Festive\nGlow', q: 'Festive' },
  { title: 'Pongal &\nTraditional', q: 'Traditional' },
  { title: 'Wedding\nGuest', q: 'Wedding' },
];
const MEMBER_PERKS = ['Free alterations', 'Design previews', 'Priority tailoring', 'Exclusive offers'];
/** Sample reviews — replace with real data from your backend when available. */
const REVIEWS = [
  { name: 'Priya S.', place: 'Madurai', rating: 5, text: 'Perfect fit from the doorstep measurement. The chudi felt made just for me!' },
  { name: 'Meenakshi R.', place: 'Madurai', rating: 5, text: 'Loved the fabric quality and the stitching. Delivered right on time.' },
  { name: 'Divya K.', place: 'Tambaram', rating: 4, text: 'Easy to customise the blouse neck and sleeves. Will order again.' },
];

export default function Home() {
  const navigate = useNavigate();
  const { tx } = useTx();
  const { t } = useLanguage();
  const { user } = useUser();
  const { query, setQuery } = useCatalogue();
  const { unreadCount } = useNotifications();
  const { wishlistCount } = useWishlist();
  const { cartCount } = useCart();
  const { materials, status } = useMaterials();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [customiseOpen, setCustomiseOpen] = useState(false);
  const [bannerIndex, setBannerIndex] = useState(0);
  const carouselRef = useRef<any>(null);
  const paused = useRef(false);
  const indexRef = useRef(0);
  indexRef.current = bannerIndex;

  // gentle auto-advance (pauses while the user is dragging)
  useEffect(() => {
    const timer = setInterval(() => {
      if (paused.current) return;
      const next = (indexRef.current + 1) % banners.length;
      setBannerIndex(next);
      carouselRef.current?.scrollTo({ x: next * BANNER_STEP, animated: true });
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const displayName = user?.name?.trim().split(' ')[0] || 'there';
  const materialCount = status === 'ready' ? materials.length : 0;
  const { designs } = useCatalogue();
  const chudi = designs.filter((d) => d.category === 'Chudi');
  const newArrivals = chudi.slice(0, 8);
  const trending = [...chudi.filter((d) => d.trending), ...chudi.filter((d) => !d.trending).slice(8)].slice(0, 8);
  const bestSellers = [...chudi].sort((x, y) => (y.rating ?? 0) - (x.rating ?? 0)).slice(0, 8);
  const openChudi = () => navigate('/designs?cat=Chudi');
  const openMaterials = () => navigate('/materials'); // material-only journey: browse -> details -> cart -> checkout
  const festive = designs.filter((d) => (d.occasions ?? []).includes('Festive'));
  const festiveImage = (i: number) => (festive[i] ?? festive[0] ?? designs[0])?.images?.full;
  const openBlouse = () => navigate('/designs?cat=Blouse');
  // Start Customising popup: go STRAIGHT into the customisation flow (same screens the "Fully Custom" /
  // "Made just for you" hero cards in Designs open), skipping the catalogue page.
  const startCustomBlouse = () => {
    setCustomiseOpen(false);
    navigate('/customize/blouse');
  };
  const startCustomChudi = () => {
    setCustomiseOpen(false);
    navigate('/customize/chudi');
  };
  const fabrics = FABRIC_ORDER.map((id) => fabricCatalogue.find((f) => f.id === id)).filter(Boolean) as typeof fabricCatalogue;
  const collectionImage = (cat: string) => designs.find((d) => d.category === cat)?.images?.full;

  const runSearch = () => navigate(`/designs${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ''}`);
  const openBanner = (action: string) => {
    if (action === 'materials') openMaterials();
    else if (action === 'customise') setCustomiseOpen(true);
    else navigate('/designs'); // 'designs' (Explore CATTERFLY / Start Customising) -> Designs page
  };

  const onBannerScroll = (event: any) => {
    const index = Math.round(event.nativeEvent.contentOffset.x / BANNER_STEP);
    setBannerIndex(Math.max(0, Math.min(2, index)));
  };

  return (
    <AppShell scroll={false} header={null}>
      <SideDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
      <Modal visible={customiseOpen} transparent animationType="fade" onRequestClose={() => setCustomiseOpen(false)}>
        <Pressable onPress={() => setCustomiseOpen(false)} style={{ flex: 1, backgroundColor: 'rgba(20,5,30,0.68)', justifyContent: 'center', paddingHorizontal: 26 }}>
          <Pressable onPress={() => {}} style={{ borderRadius: 30, overflow: 'hidden', borderWidth: 1.5, borderColor: gld(0.85), ...shadow(14, C.royalDark, 0.5) }}>
            <LinearGradient pointerEvents="none" colors={[C.royalLight, C.royal, C.royalDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
            {/* fluttering butterflies */}
            <View pointerEvents="none" style={{ position: 'absolute', top: 14, left: 16, opacity: 0.9, transform: [{ rotate: '-18deg' }] }}><RoyalButterfly size={30} tone="gold" /></View>
            <View pointerEvents="none" style={{ position: 'absolute', top: 46, right: 44, opacity: 0.55, transform: [{ rotate: '16deg' }] }}><RoyalButterfly size={22} tone="blush" /></View>
            <View pointerEvents="none" style={{ position: 'absolute', bottom: 120, left: 12, opacity: 0.4, transform: [{ rotate: '12deg' }] }}><RoyalButterfly size={20} tone="blush" /></View>
            <View pointerEvents="none" style={{ position: 'absolute', bottom: 24, right: 16, opacity: 0.7, transform: [{ rotate: '-14deg' }] }}><RoyalButterfly size={26} tone="gold" /></View>

            <Pressable onPress={() => setCustomiseOpen(false)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close" style={{ position: 'absolute', top: 12, right: 12, zIndex: 2, width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1, borderColor: gld(0.6), alignItems: 'center', justifyContent: 'center' }}>
              <X size={15} color={C.goldLight} />
            </Pressable>

            <View style={{ paddingHorizontal: 22, paddingTop: 34, paddingBottom: 26, alignItems: 'center' }}>
              <View style={{ width: 74, height: 74, borderRadius: 37, backgroundColor: 'rgba(233,201,141,0.14)', borderWidth: 1.2, borderColor: gld(0.7), alignItems: 'center', justifyContent: 'center' }}>
                <RoyalButterfly size={46} tone="gold" />
              </View>
              <Txt style={{ color: C.goldLight, fontSize: 9, fontWeight: '700', letterSpacing: 2.2, marginTop: 14 }}>MADE JUST FOR YOU</Txt>
              <Txt display style={{ color: '#fff', fontSize: 24, fontWeight: '700', marginTop: 4, textAlign: 'center' }}>Start Customising</Txt>
              <View style={{ width: '70%', marginTop: 8 }}><ButterflyDivider /></View>
              <Txt style={{ color: 'rgba(255,255,255,0.8)', fontSize: 11.5, lineHeight: 17, textAlign: 'center', marginTop: 8, marginBottom: 20 }}>What would you like to design today?</Txt>

              <Pressable onPress={startCustomBlouse} accessibilityRole="button" style={{ width: '100%', borderRadius: 999, overflow: 'hidden', ...shadow(6, '#000', 0.25) }}>
                <LinearGradient colors={[C.goldLight, C.gold]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingVertical: 15, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                  <Scissors size={16} color={C.royalDark} />
                  <Txt style={{ color: C.royalDark, fontSize: 13.5, fontWeight: '700' }}>Start Customising Blouse</Txt>
                  <ChevronRight size={15} color={C.royalDark} />
                </LinearGradient>
              </Pressable>

              <Pressable onPress={startCustomChudi} accessibilityRole="button" style={{ width: '100%', marginTop: 12, borderRadius: 999, borderWidth: 1.4, borderColor: gld(0.85), backgroundColor: 'rgba(255,255,255,0.1)', paddingVertical: 15, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                <Sparkles size={16} color={C.goldLight} />
                <Txt style={{ color: '#fff', fontSize: 13.5, fontWeight: '700' }}>Start Customising Chudi</Txt>
                <ChevronRight size={15} color={C.goldLight} />
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        {/* soft ivory → lavender ground, with butterflies fluttering all around the page */}
        <LinearGradient pointerEvents="none" colors={['#fdf6ec', '#f7eefa', '#fdf6ec', '#f3e8f7']} locations={[0, 0.35, 0.7, 1]} style={StyleSheet.absoluteFill} />
        <ButterflyScatter items={HOME_BUTTERFLIES} />

        {/* Premium header */}
        <View style={{ paddingTop: 48, paddingHorizontal: HORIZONTAL, paddingBottom: 15 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Pressable onPress={() => setDrawerOpen(true)} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: gld(0.55) }}>
                <Menu size={17} color={C.royal} />
              </Pressable>
              <View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <RoyalButterfly size={24} tone="gold" />
                  <Txt display style={{ color: C.royal, fontSize: 23, fontWeight: '800', letterSpacing: 1.1 }}>CATTERFLY</Txt>
                </View>
                <Txt style={{ color: C.goldDark, fontSize: 8, letterSpacing: 2.1, marginTop: -2, marginLeft: 30 }}>STYLE • YOUR WAY</Txt>
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: 7 }}>
              <RoundAction icon={Bell} count={unreadCount} onPress={() => navigate('/notifications')} label="Notifications" />
              <RoundAction icon={Heart} count={wishlistCount} onPress={() => navigate('/wishlist')} label="Wishlist" />
              <RoundAction icon={ShoppingCart} count={cartCount} onPress={() => navigate('/cart')} label="Shopping cart" />
            </View>
          </View>
          <Pressable onPress={() => navigate('/addresses')} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 15 }}>
            <MapPin size={13} color={C.goldDark} />
            <Txt style={{ color: ink(0.55), fontSize: 10 }}>DELIVER TO</Txt>
            <Txt style={{ color: C.royal, fontSize: 11, fontWeight: '700' }}>Add delivery PIN code</Txt>
            <ChevronRight size={12} color={C.goldDark} />
          </Pressable>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 14, borderRadius: 999, paddingHorizontal: 16, height: 46, backgroundColor: '#fff', borderWidth: 1, borderColor: gld(0.6), ...shadow(3, C.royal, 0.08) }}>
            <Search size={17} color={C.goldDark} />
            <TextInput value={query} onChangeText={setQuery} onSubmitEditing={runSearch} returnKeyType="search" placeholder={tx('Search fabrics, styles and designs')} placeholderTextColor={ink(0.35)} style={{ flex: 1, padding: 0, fontSize: 11.5, color: C.royalDark }} />
            <Pressable onPress={runSearch}><Txt style={{ color: C.royal, fontSize: 10, fontWeight: '700', letterSpacing: 0.8 }}>SEARCH</Txt></Pressable>
          </View>
        </View>

        {/* Greeting */}
        <View style={{ paddingHorizontal: HORIZONTAL, paddingTop: 4, paddingBottom: 14 }}>
          <Txt style={{ color: C.goldDark, fontSize: 10, letterSpacing: 1.4 }}>WELCOME BACK, {displayName.toUpperCase()}</Txt>
          <Txt display style={{ color: C.royal, fontSize: 22, fontWeight: '700', marginTop: 3 }}>Find your next favourite look.</Txt>
        </View>

        {/* Promotional poster carousel */}
        <View>
          <ScrollView ref={carouselRef} horizontal pagingEnabled={false} snapToInterval={BANNER_STEP} decelerationRate="fast" snapToAlignment="start" showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: HORIZONTAL, gap: 12, paddingBottom: 12 }} onScrollBeginDrag={() => { paused.current = true; }} onMomentumScrollEnd={(e: any) => { onBannerScroll(e); paused.current = false; }}>
            {banners.map((item) => <PromoBanner key={item.id} item={item} onPress={() => openBanner(item.action)} />)}
          </ScrollView>
          <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 5, marginTop: 4 }}>
            {banners.map((b, i) => <Pressable key={b.id} hitSlop={6} onPress={() => { setBannerIndex(i); carouselRef.current?.scrollTo({ x: i * BANNER_STEP, animated: true }); }} style={{ width: bannerIndex === i ? 22 : 6, height: 6, borderRadius: 4, backgroundColor: bannerIndex === i ? C.gold : roy(0.2) }} />)}
          </View>
        </View>

        <View style={{ paddingHorizontal: 40, marginTop: 22 }}><ButterflyDivider /></View>

        {/* Two independent shopping paths */}
        <View style={{ paddingHorizontal: HORIZONTAL, marginTop: 18 }}>
          <Txt style={{ color: C.goldDark, fontSize: 9, fontWeight: '700', letterSpacing: 2, textAlign: 'center' }}>CHOOSE YOUR JOURNEY</Txt>
          <Txt display style={{ color: C.royal, fontSize: 22, fontWeight: '700', marginTop: 4, textAlign: 'center' }}>How would you like to shop?</Txt>
          <View style={{ gap: 14, marginTop: 16 }}>
            <Pressable onPress={openMaterials} style={{ borderRadius: 20, overflow: 'hidden', backgroundColor: '#fff', borderWidth: 1.2, borderColor: gld(0.6), padding: 16, flexDirection: 'row', alignItems: 'center', ...shadow(5, C.royal, 0.1) }}>
              <View style={{ position: 'absolute', right: 34, top: 6, opacity: 0.35 }}><RoyalButterfly size={30} tone="blush" /></View>
              <View style={{ width: 54, height: 54, borderRadius: 27, backgroundColor: '#f7edf0', borderWidth: 1, borderColor: gld(0.6), alignItems: 'center', justifyContent: 'center' }}><ShoppingBag size={23} color={C.blush} /></View>
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Txt style={{ color: C.goldDark, fontSize: 9, fontWeight: '700', letterSpacing: 1.2 }}>BUY FABRIC ONLY</Txt>
                <Txt display style={{ color: C.royal, fontSize: 18, fontWeight: '700', marginTop: 2 }}>Shop Materials</Txt>
                <Txt style={{ color: ink(0.55), fontSize: 10, marginTop: 3 }}>Browse and buy unstitched Chudi materials.</Txt>
                {status === 'ready' && <Txt style={{ color: C.emerald, fontSize: 9, marginTop: 4 }}>{materialCount} materials available</Txt>}
              </View>
              <ChevronRight size={19} color={C.goldDark} />
            </Pressable>
            <Pressable onPress={() => navigate('/designs')} style={{ borderRadius: 20, overflow: 'hidden', backgroundColor: C.royal, borderWidth: 1.2, borderColor: gld(0.7), padding: 16, flexDirection: 'row', alignItems: 'center', ...shadow(8, C.royal, 0.3) }}>
              <LinearGradient pointerEvents="none" colors={[C.royalLight, C.royal, C.royalDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
              <View style={{ position: 'absolute', right: 34, top: 6, opacity: 0.6 }}><RoyalButterfly size={30} tone="gold" /></View>
              <View style={{ width: 54, height: 54, borderRadius: 27, backgroundColor: 'rgba(233,201,141,0.14)', borderWidth: 1, borderColor: gld(0.6), alignItems: 'center', justifyContent: 'center' }}><Scissors size={23} color={C.goldLight} /></View>
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Txt style={{ color: C.goldLight, fontSize: 9, fontWeight: '700', letterSpacing: 1.2 }}>MATERIAL + TAILORING</Txt>
                <Txt display style={{ color: '#fff', fontSize: 18, fontWeight: '700', marginTop: 2 }}>Shop & Stitch</Txt>
                <Txt style={{ color: 'rgba(255,255,255,0.78)', fontSize: 10, marginTop: 3 }}>Choose a design, customise it and get it stitched.</Txt>
                {status === 'ready' && <Txt style={{ color: C.goldLight, fontSize: 9, marginTop: 4 }}>{materialCount} materials available</Txt>}
              </View>
              <ChevronRight size={19} color={C.goldLight} />
            </Pressable>
          </View>
        </View>


        {/* ---- New Arrivals ---- */}
        <ChudiRow title="New Arrivals" list={newArrivals} onOpen={openChudi} />

        {/* ---- Shop By Fabric ---- */}
        <SectionHead title="Shop By Fabric" onViewAll={openBlouse} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: HORIZONTAL, gap: 14 }}>
          {fabrics.map((f) => (
            <Pressable key={f.id} onPress={openBlouse} style={{ alignItems: 'center', width: 62 }}>
              <View style={{ width: 58, height: 58, borderRadius: 29, padding: 2, borderWidth: 1.4, borderColor: gld(0.75), backgroundColor: '#fff', ...shadow(3, C.royal, 0.12) }}>
                <View style={{ flex: 1, borderRadius: 27, overflow: 'hidden', backgroundColor: roy(0.06) }}>
                  <CatalogImage image={f.image} fit="cover" style={{ width: '100%', height: '100%' }} />
                </View>
              </View>
              <Txt numberOfLines={1} style={{ color: C.royalDark, fontSize: 10.5, marginTop: 6 }}>{f.name}</Txt>
            </Pressable>
          ))}
        </ScrollView>

        {/* ---- Poster ---- */}
        <Pressable onPress={() => setCustomiseOpen(true)} style={{ marginHorizontal: HORIZONTAL, marginTop: 24, height: BANNER_HEIGHT, borderRadius: 22, backgroundColor: C.royalDark, ...shadow(8, C.royal, 0.25) }}>
          <View style={{ flex: 1, borderRadius: 22, overflow: 'hidden' }}>
            <ProtectedImage source={banners[1].image} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
            <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 22, borderWidth: 1.2, borderColor: gld(0.75) }} />
          </View>
        </Pressable>

        {/* ---- Trending Materials ---- */}
        <ChudiRow title="Trending Materials" list={trending.length ? trending : chudi.slice(8, 16)} onOpen={openChudi} />

        {/* ---- Featured Collections ---- */}
        <SectionHead title="Featured Collections" onViewAll={() => navigate('/designs')} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: HORIZONTAL, gap: 10 }}>
          {COLLECTIONS.map((c) => (
            <Pressable key={c.cat} onPress={() => navigate(`/designs?cat=${c.cat}`)} style={{ width: CARD_W, height: CARD_W * 1.28, borderRadius: 14, overflow: 'hidden', backgroundColor: C.royal, borderWidth: 1, borderColor: gld(0.7), ...shadow(4, C.royal, 0.2) }}>
              <CatalogImage image={collectionImage(c.cat) ?? ''} fit="cover" style={{ position: 'absolute', width: '100%', height: '100%' }} />
              <LinearGradient pointerEvents="none" colors={['transparent', 'rgba(38,5,48,0.88)']} locations={[0.35, 1]} style={StyleSheet.absoluteFill} />
              <Txt display style={{ position: 'absolute', left: 9, bottom: 9, color: C.goldLight, fontSize: 14, lineHeight: 17, fontWeight: '700' }}>{c.title}</Txt>
            </Pressable>
          ))}
        </ScrollView>

        {/* ---- Best Sellers ---- */}
        <ChudiRow title="Best Sellers" list={bestSellers} onOpen={openChudi} />

        {/* ---- Special Offers ---- */}
        <Pressable onPress={() => navigate('/offers')} style={{ marginHorizontal: HORIZONTAL, marginTop: 26, borderRadius: 20, overflow: 'hidden', borderWidth: 1.2, borderColor: gld(0.7), padding: 18, flexDirection: 'row', alignItems: 'center', ...shadow(8, C.royal, 0.28) }}>
          <LinearGradient pointerEvents="none" colors={[C.royalDark, C.royal, C.royalLight]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          <View style={{ flex: 1 }}>
            <Txt display style={{ color: C.goldLight, fontSize: 18, fontWeight: '700' }}>Special Offers For You</Txt>
            <Txt style={{ color: 'rgba(255,255,255,0.82)', fontSize: 10.5, lineHeight: 16, marginTop: 5 }}>Exclusive deals, seasonal offers and member benefits.</Txt>
            <View style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: C.goldLight }}>
              <Txt style={{ color: C.royalDark, fontSize: 10.5, fontWeight: '700' }}>View Offers</Txt>
              <ChevronRight size={13} color={C.royalDark} />
            </View>
          </View>
          <View style={{ width: 74, height: 74, borderRadius: 37, backgroundColor: 'rgba(233,201,141,0.16)', borderWidth: 1, borderColor: gld(0.6), alignItems: 'center', justifyContent: 'center' }}>
            <Gift size={34} color={C.goldLight} strokeWidth={1.5} />
          </View>
        </Pressable>

        {/* ---- Festive Collections ---- */}
        <SectionHead title="Festive Collections" onViewAll={() => navigate('/designs?q=Festive')} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: HORIZONTAL, gap: 10 }}>
          {FESTIVE.map((f, i) => (
            <Pressable key={f.q} onPress={() => navigate(`/designs?q=${encodeURIComponent(f.q)}`)} style={{ width: CARD_W, height: CARD_W * 1.28, borderRadius: 14, overflow: 'hidden', backgroundColor: C.royal, borderWidth: 1, borderColor: gld(0.7), ...shadow(4, C.royal, 0.2) }}>
              <CatalogImage image={festiveImage(i) ?? ''} fit="cover" style={{ position: 'absolute', width: '100%', height: '100%' }} />
              <LinearGradient pointerEvents="none" colors={['transparent', 'rgba(38,5,48,0.88)']} locations={[0.35, 1]} style={StyleSheet.absoluteFill} />
              <Txt display style={{ position: 'absolute', left: 9, bottom: 9, color: C.goldLight, fontSize: 14, lineHeight: 17, fontWeight: '700' }}>{f.title}</Txt>
            </Pressable>
          ))}
        </ScrollView>

        {/* ---- Design Inspiration ---- */}
        <SectionHead title="Design Inspiration" onViewAll={openBlouse} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: HORIZONTAL, gap: 10 }}>
          {INSPIRATION.map((i) => (
            <Pressable key={i.image} onPress={openBlouse} style={{ width: 82, alignItems: 'center' }}>
              <View style={{ width: 82, height: 82, borderRadius: 14, overflow: 'hidden', backgroundColor: '#fff', borderWidth: 1, borderColor: gld(0.6), ...shadow(3, C.royal, 0.1) }}>
                <CatalogImage image={i.image} fit="cover" style={{ width: '100%', height: '100%' }} />
              </View>
              <Txt style={{ color: C.royalDark, fontSize: 10.5, fontWeight: '600', textAlign: 'center', marginTop: 6, lineHeight: 14 }}>{i.label}</Txt>
            </Pressable>
          ))}
        </ScrollView>

        {/* ---- How CATTERFLY Works ---- */}
        <SectionHead title="How CATTERFLY Works" />
        <View style={{ marginHorizontal: HORIZONTAL, paddingVertical: 16, paddingHorizontal: 8, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.85)', borderWidth: 1, borderColor: gld(0.5), flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          {STEPS.map((st, i) => (
            <React.Fragment key={st.label}>
              <View style={{ flex: 1, alignItems: 'center' }}>
                <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: '#f7edf0', borderWidth: 1, borderColor: gld(0.6), alignItems: 'center', justifyContent: 'center' }}>
                  <st.icon size={20} color={C.royal} strokeWidth={1.6} />
                </View>
                <Txt style={{ color: C.royalDark, fontSize: 9.5, fontWeight: '600', textAlign: 'center', marginTop: 6, lineHeight: 13 }}>{st.label}</Txt>
              </View>
              {i < STEPS.length - 1 && <ArrowRight size={13} color={C.goldDark} style={{ marginTop: 15 }} />}
            </React.Fragment>
          ))}
        </View>

        {/* ---- CATTERFLY Membership ---- */}
        <SectionHead title="CATTERFLY Membership" onViewAll={() => navigate('/my-membership')} />
        <Pressable onPress={() => navigate('/my-membership')} style={{ marginHorizontal: HORIZONTAL, borderRadius: 20, overflow: 'hidden', borderWidth: 1.2, borderColor: gld(0.7), padding: 18, ...shadow(8, C.royal, 0.28) }}>
          <LinearGradient pointerEvents="none" colors={[C.royalDark, C.royal, C.royalLight]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Crown size={20} color={C.goldLight} strokeWidth={1.6} />
            <Txt display style={{ color: C.goldLight, fontSize: 17, fontWeight: '700' }}>Essentials & Signature</Txt>
          </View>
          <Txt style={{ color: 'rgba(255,255,255,0.82)', fontSize: 10.5, lineHeight: 16, marginTop: 6 }}>Unlock free alterations, priority tailoring and exclusive member offers.</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
            {MEMBER_PERKS.map((m) => (
              <View key={m} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 14, backgroundColor: 'rgba(233,201,141,0.16)', borderWidth: 1, borderColor: gld(0.5) }}>
                <Check size={11} color={C.goldLight} />
                <Txt style={{ color: '#fff', fontSize: 9.5 }}>{m}</Txt>
              </View>
            ))}
          </View>
          <View style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 14, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: C.goldLight }}>
            <Txt style={{ color: C.royalDark, fontSize: 10.5, fontWeight: '700' }}>View Membership</Txt>
            <ChevronRight size={13} color={C.royalDark} />
          </View>
        </Pressable>

        {/* ---- Customer Reviews ---- */}
        <SectionHead title="Customer Reviews" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: HORIZONTAL, gap: 12 }}>
          {REVIEWS.map((r) => (
            <View key={r.name} style={{ width: SCREEN_WIDTH * 0.72, padding: 16, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.92)', borderWidth: 1, borderColor: gld(0.5), ...shadow(3, C.royal, 0.08) }}>
              <Quote size={18} color={C.goldDark} />
              <Txt style={{ color: C.royalDark, fontSize: 11.5, lineHeight: 17, marginTop: 6 }}>{r.text}</Txt>
              <View style={{ flexDirection: 'row', gap: 2, marginTop: 10 }}>
                {[1, 2, 3, 4, 5].map((n) => <Star key={n} size={12} color={C.gold} fill={n <= r.rating ? C.gold : 'transparent'} />)}
              </View>
              <Txt style={{ color: C.royal, fontSize: 11, fontWeight: '700', marginTop: 6 }}>{r.name}</Txt>
              <Txt style={{ color: ink(0.5), fontSize: 9 }}>{r.place}</Txt>
            </View>
          ))}
        </ScrollView>

        {/* ---- About CATTERFLY ---- */}
        <SectionHead title="About CATTERFLY" onViewAll={() => navigate('/about')} />
        <Pressable onPress={() => navigate('/about')} style={{ marginHorizontal: HORIZONTAL, padding: 16, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.9)', borderWidth: 1, borderColor: gld(0.5), flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <RoyalButterfly size={34} tone="gold" />
          <View style={{ flex: 1 }}>
            <Txt numberOfLines={4} style={{ color: ink(0.7), fontSize: 10.5, lineHeight: 16 }}>{t('aboutDescription')}</Txt>
            <Txt style={{ color: C.goldDark, fontSize: 10.5, fontWeight: '700', marginTop: 6 }}>Learn more</Txt>
          </View>
          <ChevronRight size={16} color={C.goldDark} />
        </Pressable>

        {/* Brand value */}
        <View style={{ marginHorizontal: HORIZONTAL, marginTop: 22, padding: 16, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.85)', borderWidth: 1, borderColor: gld(0.5), flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <RoyalButterfly size={34} tone="purple" />
          <View style={{ flex: 1 }}>
            <Txt display style={{ color: C.royal, fontSize: 13, fontWeight: '700' }}>Made personal, made by CATTERFLY</Txt>
            <Txt style={{ color: ink(0.58), fontSize: 9.5, marginTop: 3, lineHeight: 14 }}>Shop fabric on its own, or make it yours with our tailoring service.</Txt>
          </View>
          <Sparkles size={16} color={C.goldDark} />
        </View>

        <View style={{ paddingHorizontal: 60, marginTop: 24, alignItems: 'center' }}>
          <ButterflyDivider tone="purple" />
          <Txt display style={{ color: C.goldDark, fontSize: 11, letterSpacing: 3, marginTop: 10 }}>YOUR FABRIC • YOUR STYLE</Txt>
        </View>
      </ScrollView>
    </AppShell>
  );
}