// LOCATION: src/pages/Home.tsx   (REPLACE the existing file)
import React, { useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { Bell, Camera, ChevronRight, Compass, Heart, Menu, PackagePlus, Ruler, Search, ShoppingBag, ShoppingCart, Tag } from 'lucide-react-native';
import { AppShell, SideDrawer } from '../components/layout';
import { DesignThumb } from '../components/catalog';
import { WingButterfly, Sparkle4 } from '../components/decor';
import { PayNowBanner } from '../components/PayNowBanner'; // NEW (Quick-Pay)
import { SectionHeader, Sheet, Silk, Twinkle, Drift, Txt } from '../ui';
import { useNavigate } from '../nav/router';
import { useUser } from '../contexts/UserContext';
import { useCatalogue } from '../contexts/CatalogueContext';
import { useNotifications } from '../contexts/NotificationContext';
import { useWishlist } from '../contexts/WishlistContext';
import { useCart } from '../contexts/CartContext';
import { useLanguage } from '../contexts/LanguageContext';
import { C, ink, roy, shadow } from '../theme';

// The four things a customer can do right now. Everything else on Home is secondary.
// `to: null` = "New Order" opens a small chooser sheet instead of navigating straight away.
const primaryActions = [
  { icon: PackagePlus, labelKey: 'qaNewOrder' as const, to: null },
  { icon: ShoppingBag, labelKey: 'myOrders' as const, to: '/orders' },
  { icon: Ruler, labelKey: 'qaMeasurements' as const, to: '/measurement-choice' },
  { icon: Compass, labelKey: 'homeExploreDesigns' as const, to: '/designs' },
];

const BUTTERFLIES = [
  { top: '8%', left: '12%', size: 26, color: '#F4C77A', duration: 9000 },
  { top: '22%', left: '78%', size: 20, color: '#F5C6D6', duration: 11000 },
  { top: '46%', left: '6%', size: 18, color: '#F4C77A', duration: 10000 },
  { top: '58%', left: '82%', size: 24, color: '#F5C6D6', duration: 12000 },
] as const;
const SPARKLES = [
  { top: '4%', left: '48%', size: 14, delay: 0 },
  { top: '16%', left: '68%', size: 10, delay: 500 },
  { top: '30%', left: '30%', size: 12, delay: 1000 },
  { top: '66%', left: '10%', size: 13, delay: 800 },
] as const;

function DecorativeLayer() {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 300, zIndex: 10 }}>
      {BUTTERFLIES.map((b, i) => (
        <Drift key={i} duration={b.duration} path={[[0, 0, -4], [14, -18, 6], [-10, -30, -6], [-22, -8, 4], [0, 0, -4]]} style={{ position: 'absolute', top: b.top, left: b.left }}>
          <WingButterfly width={b.size} color={b.color} />
        </Drift>
      ))}
      {SPARKLES.map((s, i) => (
        <Twinkle key={i} duration={2600} delay={s.delay} style={{ position: 'absolute', top: s.top, left: s.left }}>
          <Sparkle4 size={s.size} color="#FFF3D6" />
        </Twinkle>
      ))}
    </View>
  );
}

export default function Home() {
  const navigate = useNavigate();
  const { user } = useUser();
  const { designs, query, setQuery } = useCatalogue();
  const { unreadCount } = useNotifications();
  const { wishlistCount } = useWishlist();
  const { cartCount } = useCart();
  const { t } = useLanguage();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [newOrderOpen, setNewOrderOpen] = useState(false);
  const tr = (key: string, fallback: string) => {
    const v = t(key as any);
    return !v || v === key ? fallback : v;
  };

  const startOptions = [
    { label: tr('homeStartCatalogue', 'Choose from our designs'), to: '/designs' },
    { label: t('customKurtiTitle'), to: '/customize/kurti' },
    { label: t('customBlouseTitle'), to: '/customize/blouse' },
    { label: tr('homeStartUpload', 'Upload a design you love'), to: '/design-upload' },
  ];
  const go = (to: string) => {
    setNewOrderOpen(false);
    navigate(to);
  };

  const runSearch = () => navigate(`/designs${query ? `?q=${encodeURIComponent(query)}` : ''}`);

  const IconButton = ({ icon: Icon, count, onPress }: { icon: any; count: number; onPress: () => void }) => (
    <Pressable onPress={onPress} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' }}>
      <Icon size={17} color={C.goldLight} />
      {count > 0 && (
        <View style={{ position: 'absolute', top: -4, right: -4, width: 16, height: 16, borderRadius: 8, backgroundColor: C.blush, alignItems: 'center', justifyContent: 'center' }}>
          <Txt style={{ fontSize: 9, color: '#fff', fontWeight: '700' }}>{count}</Txt>
        </View>
      )}
    </Pressable>
  );

  return (
    <AppShell scroll={false} statusBar="light" header={null}>
      <SideDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
      <Sheet visible={newOrderOpen} onClose={() => setNewOrderOpen(false)}>
        <Txt display style={{ fontSize: 16, fontWeight: '600' }}>{tr('homeStartOrderTitle', 'How would you like to start?')}</Txt>
        <View style={{ marginTop: 14, gap: 10 }}>
          {startOptions.map((o) => (
            <Pressable key={o.to} onPress={() => go(o.to)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 14, borderWidth: 1, borderColor: roy(0.12), paddingVertical: 14, paddingHorizontal: 16 }}>
              <Txt style={{ fontSize: 14, fontWeight: '500', color: C.royalDark }}>{o.label}</Txt>
              <ChevronRight size={16} color={ink(0.4)} />
            </Pressable>
          ))}
        </View>
      </Sheet>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
        <View>
          <DecorativeLayer />
          <Silk style={{ paddingTop: 54, paddingHorizontal: 20, paddingBottom: 28, borderBottomLeftRadius: 28, borderBottomRightRadius: 28, overflow: 'hidden' }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, flex: 1 }}>
                <Pressable onPress={() => setDrawerOpen(true)} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' }}>
                  <Menu size={17} color={C.goldLight} />
                </Pressable>
                <View style={{ paddingTop: 2, flexShrink: 1 }}>
                  <Txt style={{ color: 'rgba(253,246,236,0.7)', fontSize: 12 }}>{t('homeHello')}, {user?.name ?? ''} 👋</Txt>
                  <Txt display style={{ color: '#fdf6ec', fontSize: 20, fontWeight: '600', marginTop: 2 }}>{t('homeHeading')}</Txt>
                </View>
              </View>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <IconButton icon={Bell} count={unreadCount} onPress={() => navigate('/notifications')} />
                <IconButton icon={Heart} count={wishlistCount} onPress={() => navigate('/wishlist')} />
                <IconButton icon={ShoppingCart} count={cartCount} onPress={() => navigate('/cart')} />
              </View>
            </View>

            {/* Primary actions: 2 x 2, big and obvious */}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 22, marginHorizontal: -6 }}>
              {primaryActions.map(({ icon: Icon, labelKey, to }) => (
                <View key={labelKey} style={{ width: '50%', padding: 6 }}>
                  <Pressable
                    onPress={() => (to ? navigate(to) : setNewOrderOpen(true))}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(212,166,97,0.35)', paddingVertical: 14, paddingHorizontal: 14 }}
                  >
                    <View style={[{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center' }, shadow(6, '#000', 0.3)]}>
                      <Icon size={18} color={C.royalDark} strokeWidth={1.75} />
                    </View>
                    <Txt numberOfLines={2} style={{ flex: 1, fontSize: 13, fontWeight: '600', color: '#fdf6ec', lineHeight: 17 }}>{t(labelKey as any)}</Txt>
                  </Pressable>
                </View>
              ))}
            </View>
          </Silk>
        </View>

        <View style={{ paddingHorizontal: 20, paddingTop: 20 }}>
          {/* NEW (Quick-Pay): shows only when an order is waiting for payment */}
          <PayNowBanner style={{ marginBottom: 16 }} />

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 999, backgroundColor: '#fff', borderWidth: 1, borderColor: roy(0.1), paddingHorizontal: 16, paddingVertical: 12, ...shadow(2, C.royal, 0.08) }}>
              <Search size={16} color={ink(0.4)} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                onSubmitEditing={runSearch}
                placeholder={t('homeSearchPlaceholder')}
                placeholderTextColor={ink(0.35)}
                style={{ flex: 1, fontSize: 14, color: C.royalDark, padding: 0 }}
              />
            </View>
            <Pressable onPress={() => navigate('/design-upload')} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(212,166,97,0.15)', borderWidth: 1, borderColor: 'rgba(212,166,97,0.4)', alignItems: 'center', justifyContent: 'center' }}>
              <Camera size={17} color={C.goldDark} />
            </Pressable>
          </View>

          <View style={{ marginTop: 26 }}>
            <SectionHeader title={t('homeRecommended')} action={t('homeViewAll')} onAction={() => navigate('/ai-recommend')} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
              {designs.slice(0, 6).map((d) => (
                <Pressable key={d.id} onPress={() => navigate(`/designs/${d.id}`)} style={{ width: 128 }}>
                  <DesignThumb design={d} style={{ width: 128, height: 144 }} />
                  <Txt numberOfLines={1} style={{ fontSize: 12, fontWeight: '600', marginTop: 8 }}>{d.name}</Txt>
                  <Txt style={{ fontSize: 12, color: C.goldDark, fontWeight: '700' }}>₹{d.price.toLocaleString('en-IN')}</Txt>
                </Pressable>
              ))}
            </ScrollView>
          </View>

          {/* Secondary: small shortcuts instead of big banners */}
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 24 }}>
            {[
              { icon: Tag, label: t('qaOffers'), to: '/offers' },
              { icon: Heart, label: t('homeBridalCollection'), to: '/designs?cat=Bridal' },
            ].map(({ icon: Icon, label, to }) => (
              <Pressable key={to} onPress={() => navigate(to)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, backgroundColor: '#fff', borderWidth: 1, borderColor: roy(0.1), paddingVertical: 12, paddingHorizontal: 12 }}>
                <Icon size={15} color={C.goldDark} />
                <Txt numberOfLines={1} style={{ flex: 1, fontSize: 12, fontWeight: '500', color: C.royalDark }}>{label}</Txt>
                <ChevronRight size={14} color={ink(0.35)} />
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>
    </AppShell>
  );
}