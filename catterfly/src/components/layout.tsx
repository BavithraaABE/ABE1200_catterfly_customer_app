// LOCATION: src/components/layout.tsx   (REPLACE the existing file)
// CHANGE: bottom navigation is now five items — Home · Designs · Wishlist · Cart · Profile (Orders moved under Profile > My Orders).
//         Cart / Wishlist show a small count badge. No other file needs to change (Cart, Wishlist, Profile pages already use AppShell).
import React, { type ReactNode } from 'react';
import { Alert, Image, Linking, Modal, Pressable, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, Heart, Home, ShoppingBag, Sparkles } from 'lucide-react-native';
import { C, GOLD_GRADIENT, gld, ink, roy, shadow } from '../theme';
import { Sheen, Txt } from '../ui';
import { useCurrentPath, useNavigate, useSwitchTab } from '../nav/router';
import { useLanguage } from '../contexts/LanguageContext';
import { useUser } from '../contexts/UserContext';
import { useCart } from '../contexts/CartContext';
import { useWishlist } from '../contexts/WishlistContext';
import { useAuth } from '../contexts/AuthContext';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing } from 'react-native';
import { Camera, CalendarDays, LogOut, ChevronRight, Store, Crown, Shirt, User as UserIcon, Phone, Mail } from 'lucide-react-native';
import { CONTACT, callUs, emailUs } from '../data/contact'; // NEW

const LOGO = require('../../assets/brand/logo.png');

/** Round logo with the golden halo (Logo.tsx). */
export function Logo({ size = 220 }: { size?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#3b0a45',
        ...shadow(14, '#e3b211', 0.85),
      }}
    >
      <Image source={LOGO} style={{ width: size, height: size, borderRadius: size / 2 }} resizeMode="contain" />
    </View>
  );
}
export { LOGO };

export function TopHeader({
  title,
  right,
  onBack,
  transparent,
}: {
  title: string;
  right?: ReactNode;
  onBack?: () => void;
  transparent?: boolean;
}) {
  const navigate = useNavigate();
  return (
    <View
      style={[
        { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14 },
        !transparent && { backgroundColor: 'rgba(253,246,236,0.95)', borderBottomWidth: 1, borderBottomColor: gld(0.15) },
      ]}
    >
      <BackButton onPress={() => (onBack ? onBack() : navigate(-1))} />
      <Txt display style={{ fontSize: 16, fontWeight: '600' }} numberOfLines={1}>
        {title}
      </Txt>
      <View style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}>{right}</View>
    </View>
  );
}

export function BackButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      style={{
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#fff',
        borderWidth: 1,
        borderColor: gld(0.3),
        alignItems: 'center',
        justifyContent: 'center',
        ...shadow(2, C.royal, 0.12),
      }}
    >
      <ChevronLeft size={18} color={C.royal} />
    </Pressable>
  );
}

type TabKey = 'home' | 'designs' | 'wishlist' | 'cart' | 'profile';
const TABS: { key: TabKey; to: string; Icon: any; labelKey?: 'navHome' | 'navDesigns' }[] = [
  { key: 'home', to: '/home', Icon: Home, labelKey: 'navHome' },
  { key: 'designs', to: '/designs', Icon: Sparkles, labelKey: 'navDesigns' },
  { key: 'wishlist', to: '/wishlist', Icon: Heart },
  { key: 'cart', to: '/cart', Icon: ShoppingBag },
  { key: 'profile', to: '/profile', Icon: UserIcon },
];
const TAB_LABELS = {
  en: { wishlist: 'Wishlist', cart: 'Cart', profile: 'Profile' },
  ta: { wishlist: 'விருப்பப்பட்டியல்', cart: 'கூடை', profile: 'சுயவிவரம்' },
} as const;
/** Screens opened from a tab that should keep that tab highlighted. */
const TAB_CHILDREN: Record<string, TabKey> = { '/orders': 'profile', '/settings': 'profile' };

export function BottomNav() {
  const { t, language } = useLanguage();
  const labels = TAB_LABELS[language as 'en' | 'ta'] ?? TAB_LABELS.en;
  const path = useCurrentPath();
  const switchTab = useSwitchTab();
  const insets = useSafeAreaInsets();
  const { cartCount } = useCart();
  const { wishlistCount } = useWishlist();
  const badges: Partial<Record<TabKey, number>> = { wishlist: wishlistCount, cart: cartCount };
  const activeKey = TABS.find((x) => x.to === path)?.key ?? TAB_CHILDREN[path];
  return (
    <View
      style={{
        backgroundColor: 'rgba(255,255,255,0.97)',
        borderTopWidth: 1,
        borderTopColor: gld(0.25),
        paddingTop: 10,
        paddingBottom: Math.max(8, insets.bottom),
        flexDirection: 'row',
        paddingHorizontal: 6,
        ...shadow(10, '#000', 0.08),
      }}
    >
      {TABS.map(({ key, to, Icon, labelKey }) => {
        const active = activeKey === key;
        const badge = badges[key] ?? 0;
        const label = labelKey ? t(labelKey) : labels[key as 'wishlist' | 'cart' | 'profile'];
        return (
          <Pressable
            key={key}
            onPress={() => path !== to && switchTab(to)}
            accessibilityRole="button"
            accessibilityLabel={label}
            style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 8, borderRadius: 16, gap: 2 }}
          >
            {active && (
              <>
                <View style={{ ...StyleSheet.absoluteFill, left: 4, right: 4, top: -6, borderRadius: 16, backgroundColor: gld(0.13) }} />
                <View style={{ position: 'absolute', top: -10, width: 4, height: 4, borderRadius: 2, backgroundColor: C.goldDark }} />
              </>
            )}
            <View style={{ transform: [{ translateY: active ? -2 : 0 }] }}>
              <Icon size={21} strokeWidth={active ? 2.1 : 1.5} color={active ? C.goldDark : ink(0.4)} />
              {badge > 0 && (
                <View style={{ position: 'absolute', top: -5, right: -9, minWidth: 15, height: 15, borderRadius: 8, backgroundColor: C.royal, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 }}>
                  <Txt style={{ fontSize: 9, fontWeight: '700', color: C.goldLight }}>{badge > 99 ? '99+' : badge}</Txt>
                </View>
              )}
            </View>
            <Txt numberOfLines={1} style={{ fontSize: 10, letterSpacing: 0.2, fontWeight: active ? '600' : '500', color: active ? C.royal : ink(0.4) }}>{label}</Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

interface PageProps {
  title?: string;
  right?: ReactNode;
  onBack?: () => void;
  /** show the bottom tab bar (AppShell) */
  nav?: boolean;
  /** fixed bar pinned to the bottom (e.g. "Proceed to checkout") */
  bottom?: ReactNode;
  bg?: string;
  scroll?: boolean;
  /** draw content edge-to-edge under the status bar (page draws its own header) */
  bleed?: boolean;
  statusBar?: 'light' | 'dark';
  contentStyle?: StyleProp<ViewStyle>;
  header?: ReactNode;
  children?: ReactNode;
  overlay?: ReactNode;
}

/** Screen scaffold: safe area + sticky header + scrolling body + fixed bottom bar + tab bar. */
export function Page({
  title,
  right,
  onBack,
  nav,
  bottom,
  bg = C.ivory,
  scroll = true,
  bleed,
  statusBar = 'dark',
  contentStyle,
  header,
  children,
  overlay,
}: PageProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: bg, paddingTop: bleed ? 0 : insets.top }}>
      <StatusBar style={statusBar} />
      {header ?? (title !== undefined ? <TopHeader title={title} right={right} onBack={onBack} /> : null)}
      {scroll ? (
        <ScrollView
          style={{ flex: 1 }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={[{ flexGrow: 1 }, contentStyle]}
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, contentStyle]}>{children}</View>
      )}
      {bottom ? (
        <View
          style={{
            paddingHorizontal: 16,
            paddingTop: 16,
            paddingBottom: Math.max(16, insets.bottom + 8),
            backgroundColor: 'rgba(255,255,255,0.97)',
            borderTopWidth: 1,
            borderTopColor: gld(0.2),
          }}
        >
          {bottom}
        </View>
      ) : null}
      {nav ? <BottomNav /> : null}
      {overlay}
    </View>
  );
}

export const AppShell = (p: Omit<PageProps, 'nav'>) => <Page {...p} nav />;

/* ------------------------------------------------------------------ */
/* Side drawer                                                        */
/* ------------------------------------------------------------------ */

const drawerMenu = [
  { icon: UserIcon, labelKey: 'drawerMyProfile' as const, to: '/profile' },
  { icon: Camera, labelKey: 'drawerUploadReference' as const, to: '/design-upload' },
  { icon: Shirt, labelKey: 'drawerVirtualFitCheck' as const, to: '/video-call-measurement' },
  { icon: CalendarDays, labelKey: 'drawerBookAppointment' as const, to: '/book-measurement' },
];

export function SideDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const { user } = useUser();
  const { logout } = useAuth();
  const { t } = useLanguage();
  const initial = (user?.name?.[0] ?? '?').toUpperCase();
  const [avatarFailed, setAvatarFailed] = useState(false);
  const avatarUri = user?.avatarUrl && !avatarFailed ? user.avatarUrl : undefined;
  useEffect(() => { setAvatarFailed(false); }, [user?.avatarUrl]);
  const x = useRef(new Animated.Value(-320)).current;
  const backdrop = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(x, { toValue: open ? 0 : -320, duration: 340, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(backdrop, { toValue: open ? 1 : 0, duration: 300, useNativeDriver: true }),
    ]).start();
  }, [open, x, backdrop]);

  const go = (to: string) => {
    onClose();
    navigate(to);
  };
  const handleLogout = () => {
    Alert.alert(
      'Log out of CATTERFLY?',
      'Are you sure you want to log out? You will need to sign in again to access your account.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            onClose();
            await logout();
            navigate('/login', { reset: true });
          },
        },
      ],
    );
  };

  if (!open && (x as any).__getValue?.() === -320) {
    // still render so the slide-out animation can play, but skip interaction
  }

  return (
    <Modal transparent visible={open} animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1 }}>
        <Animated.View style={{ ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.5)', opacity: backdrop }}>
          <Pressable style={{ flex: 1 }} onPress={onClose} />
        </Animated.View>
        <Animated.View
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            width: '84%',
            maxWidth: 330,
            borderTopRightRadius: 28,
            borderBottomRightRadius: 28,
            overflow: 'hidden',
            borderWidth: 1,
            borderLeftWidth: 0,
            borderColor: gld(0.4),
            backgroundColor: C.gold,
            transform: [{ translateX: x }],
            ...shadow(20, C.royalDark, 0.5),
          }}
        >
          <LinearGradient colors={GOLD_GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          <Sheen />
          <View style={{ flex: 1 }}>
            <View style={{ backgroundColor: C.royal }}>
              <LinearGradient colors={[C.royal, C.royalDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingHorizontal: 20, paddingTop: 28, paddingBottom: 32 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Image source={LOGO} style={{ width: 28, height: 28, borderRadius: 8 }} />
                  <Txt style={{ color: '#fff', fontSize: 12, fontWeight: '800', letterSpacing: 2 }}>CATTERFLY</Txt>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 24 }}>
                  <View style={{ width: 68, height: 68, borderRadius: 34, padding: 3, backgroundColor: C.goldLight }}>
                    <View style={{ flex: 1, borderRadius: 32, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                      {avatarUri ? (
                        <Image
                          source={{ uri: avatarUri }}
                          style={{ width: '100%', height: '100%' }}
                          resizeMode="cover"
                          onError={() => setAvatarFailed(true)}
                        />
                      ) : (
                        <Txt display style={{ fontSize: 24, fontWeight: '700', color: C.royal }}>{initial}</Txt>
                      )}
                    </View>
                    {user?.membership === 'Catterfly Plus' && (
                      <View style={{ position: 'absolute', bottom: -2, right: -2, width: 24, height: 24, borderRadius: 12, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.royal }}>
                        <Crown size={12} color={C.royal} strokeWidth={2.2} />
                      </View>
                    )}
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Txt display numberOfLines={1} style={{ color: '#fff', fontWeight: '700', fontSize: 17 }}>{user?.name || t('drawerGuest')}</Txt>
                    <Txt numberOfLines={1} style={{ color: 'rgba(255,255,255,0.7)', fontSize: 12, marginTop: 4 }}>{user?.phone || user?.email}</Txt>
                    {user?.membership === 'Catterfly Plus' && (
                      <View style={{ marginTop: 8, alignSelf: 'flex-start', borderRadius: 999, borderWidth: 1, borderColor: 'rgba(233,201,141,0.4)', backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 10, paddingVertical: 3 }}>
                        <Txt style={{ fontSize: 10, fontWeight: '600', color: C.goldLight }}>✨ {t('catterflyPlus')}</Txt>
                      </View>
                    )}
                  </View>
                </View>
              </LinearGradient>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(253,246,236,0.95)', paddingVertical: 10 }}>
              <View style={{ flex: 1, height: 1, backgroundColor: roy(0.2) }} />
              <View style={{ width: 6, height: 6, backgroundColor: C.gold, transform: [{ rotate: '45deg' }], marginHorizontal: 8 }} />
              <View style={{ flex: 1, height: 1, backgroundColor: roy(0.2) }} />
            </View>
            <ScrollView style={{ flex: 1, backgroundColor: 'rgba(253,246,236,0.95)' }} contentContainerStyle={{ paddingTop: 4 }}>
              {drawerMenu.map(({ icon: Icon, labelKey, to }) => (
                <Pressable key={labelKey} onPress={() => go(to)} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingVertical: 14 }}>
                  <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: roy(0.08), alignItems: 'center', justifyContent: 'center' }}>
                    <Icon size={17} color={C.royal} strokeWidth={1.6} />
                  </View>
                  <Txt style={{ flex: 1, fontSize: 13.5, fontWeight: '600', color: roy(0.9) }}>{t(labelKey)}</Txt>
                  <ChevronRight size={16} color={roy(0.3)} />
                </Pressable>
              ))}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 20, marginVertical: 10 }}>
                <View style={{ flex: 1, height: 1, backgroundColor: roy(0.1) }} />
                <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: roy(0.2) }} />
                <View style={{ flex: 1, height: 1, backgroundColor: roy(0.1) }} />
              </View>
              <Pressable onPress={handleLogout} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingVertical: 14 }}>
                <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: '#fef2f2', alignItems: 'center', justifyContent: 'center' }}>
                  <LogOut size={17} color="#ef4444" strokeWidth={1.6} />
                </View>
                <Txt style={{ fontSize: 13.5, fontWeight: '600', color: '#ef4444' }}>{t('logout')}</Txt>
              </Pressable>
              <View style={{ marginTop: 12, paddingHorizontal: 16 }}>
                <View style={{ flexDirection: 'row', gap: 10, borderRadius: 16, borderWidth: 1, borderColor: gld(0.3), backgroundColor: 'rgba(255,255,255,0.8)', padding: 14 }}>
                  <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: roy(0.08), alignItems: 'center', justifyContent: 'center' }}>
                    <Store size={16} color={C.royal} strokeWidth={1.6} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Txt style={{ fontSize: 12.5, fontWeight: '800', color: C.royal }}>{t('drawerStudioName')}</Txt>
                    <Txt style={{ fontSize: 11, color: roy(0.7), marginTop: 2, lineHeight: 15 }}>
                      {t('drawerStudioAddressLine1')}{'\n'}{t('drawerStudioAddressLine2')}
                    </Txt>
                  </View>
                </View>
              </View>

              {/* NEW: tap-to-call / tap-to-mail, just below the studio address */}
              <View style={{ marginTop: 10, paddingHorizontal: 16 }}>
                <View style={{ borderRadius: 16, borderWidth: 1, borderColor: gld(0.3), backgroundColor: 'rgba(255,255,255,0.8)', paddingVertical: 4, paddingHorizontal: 14 }}>
                  <Pressable onPress={callUs} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 }}>
                    <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: roy(0.08), alignItems: 'center', justifyContent: 'center' }}>
                      <Phone size={16} color={C.royal} strokeWidth={1.6} />
                    </View>
                    <Txt style={{ flex: 1, fontSize: 12.5, fontWeight: '600', color: C.royal }}>{CONTACT.phoneDisplay}</Txt>
                  </Pressable>
                  <View style={{ height: 1, backgroundColor: roy(0.08) }} />
                  <Pressable onPress={emailUs} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 }}>
                    <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: roy(0.08), alignItems: 'center', justifyContent: 'center' }}>
                      <Mail size={16} color={C.royal} strokeWidth={1.6} />
                    </View>
                    <Txt numberOfLines={1} style={{ flex: 1, fontSize: 12.5, fontWeight: '600', color: C.royal }}>{CONTACT.email}</Txt>
                  </Pressable>
                </View>
              </View>
              <View style={{ height: 20 }} />
            </ScrollView>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}