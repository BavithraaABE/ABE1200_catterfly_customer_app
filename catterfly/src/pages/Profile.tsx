// LOCATION: src/pages/Profile.tsx   (REPLACE the existing file)
// CHANGE (Privacy Centre): NEW menu row "Privacy Centre" (ACCOUNT & SUPPORT) -> /privacy-centre. Nothing else changed.
// CHANGE: NEW menu row "My Membership" (CATTERFLY Essentials / Signature) → /my-membership, with a live plan chip. Nothing else changed.
// EARLIER: the "Payments" row opens /payments. Added the CATTERFLY Membership entry + level chip (opens /membership).
import React, { useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { Award, ChevronRight, Camera, CreditCard, Crown, Gift, Heart, Info, LifeBuoy, Lock, LogOut, MapPin, Settings, ShoppingBag, Sparkles, Tag, UserRound, X } from 'lucide-react-native';
import { Alert, Image, Pressable, View } from 'react-native';
import { AppShell } from '../components/layout';
import { OrnamentRule } from '../components/decor';
import { useUser } from '../contexts/UserContext';
import { useAuth } from '../contexts/AuthContext';
import { useSubscription } from '../contexts/SubscriptionContext';
import { useMembership } from '../lib/membership';
import { usePlanMembership } from '../contexts/MembershipPlanContext'; // NEW: Essentials / Signature
import { useLanguage } from '../contexts/LanguageContext';
import { useNavigate } from '../nav/router';
import { C, gld, ink, roy, shadow } from '../theme';
import { Field, Sheet, Txt } from '../ui';

// The Profile home screen follows the customer's requested 12-item navigation order.
type MenuItem = { icon: typeof MapPin; to: string; label: string; badge?: 'plan' };
type MenuGroup = { label: string; items: MenuItem[] };

const groups: MenuGroup[] = [
  {
    label: 'PROFILE',
    items: [
      { icon: UserRound, label: 'My Profile / Customer Preferences', to: '/customer-preferences' },
    ],
  },
  {
    label: 'SHOPPING & BENEFITS',
    items: [
      { icon: ShoppingBag, label: 'My Orders', to: '/orders' },
      { icon: Heart, label: 'Wishlist', to: '/wishlist' },
      { icon: Award, label: 'CATTERFLY Membership', to: '/membership' },
      { icon: Crown, label: 'My Membership', to: '/my-membership', badge: 'plan' }, // NEW: Essentials / Signature
      { icon: Gift, label: 'Invite Friends', to: '/referral' },
      { icon: Tag, label: 'Rewards and Coupons', to: '/rewards-coupons' },
      { icon: CreditCard, label: 'Payments', to: '/payments' },
    ],
  },
  {
    label: 'ACCOUNT & SUPPORT',
    items: [
      { icon: MapPin, label: 'Manage Account and Addresses', to: '/my-account' },
      { icon: LifeBuoy, label: 'Help Centre', to: '/help-support' },
      { icon: Settings, label: 'Settings', to: '/settings' },
      { icon: Lock, label: 'Privacy Centre', to: '/privacy-centre' },
      { icon: Info, label: 'Legal and Policies', to: '/legal-policies' },
    ],
  },
];
export default function Profile() {
  const navigate = useNavigate();
  const { user, updateUser } = useUser();
  const { logout } = useAuth();
  const { isMember } = useSubscription();
  const membership = useMembership();
  const plan = usePlanMembership(); // NEW
  const { t } = useLanguage();
  const [editOpen, setEditOpen] = useState(false);
  const [nameDraft, setNameDraft] = useState(user?.name ?? '');
  const [avatarDraft, setAvatarDraft] = useState(user?.avatarUrl ?? '');

  const openEditor = () => {
    setNameDraft(user?.name ?? '');
    setAvatarDraft(user?.avatarUrl ?? '');
    setEditOpen(true);
  };

  const pickAvatar = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85, allowsEditing: true, aspect: [1, 1] });
    if (!result.canceled && result.assets[0]) setAvatarDraft(result.assets[0].uri);
  };

  const handleSave = () => {
    updateUser({ name: nameDraft.trim() || user?.name, avatarUrl: avatarDraft });
    setEditOpen(false);
  };

  const confirmLogout = () => {
    Alert.alert(
      'Log out of CATTERFLY?',
      'Are you sure you want to log out? You will need to sign in again to access your account.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            await logout();
            navigate('/login', { reset: true });
          },
        },
      ],
    );
  };

  return (
    <AppShell header={null} contentStyle={{ paddingBottom: 24 }}>
      <View style={{ backgroundColor: C.royal, paddingTop: 48, paddingHorizontal: 20, paddingBottom: 40, borderBottomLeftRadius: 40, borderBottomRightRadius: 40, overflow: 'hidden' }}>
        <View style={{ position: 'absolute', top: -40, right: -40, width: 160, height: 160, borderRadius: 80, backgroundColor: 'rgba(233,201,141,0.15)' }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <Pressable onPress={openEditor} style={[{ width: 80, height: 80, borderRadius: 40, backgroundColor: C.goldLight, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, shadow(6, C.gold, 0.4)]}>
            {user?.avatarUrl ? (
              <Image source={{ uri: user.avatarUrl }} style={{ width: '100%', height: '100%' }} />
            ) : (
              <Txt display style={{ fontSize: 26, fontWeight: '600', color: C.royalDark }}>{user?.name?.charAt(0) ?? '?'}</Txt>
            )}
            <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(38,5,48,0.55)', paddingVertical: 4, alignItems: 'center' }}>
              <Camera size={13} color="#fff" />
            </View>
          </Pressable>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Pressable onPress={openEditor}>
              <Txt display numberOfLines={1} style={{ color: '#fdf6ec', fontSize: 19, fontWeight: '600' }}>{user?.name}</Txt>
            </Pressable>
            {!!user?.customerId && <Txt style={{ color: C.goldLight, fontSize: 11, fontWeight: '600', letterSpacing: 0.8, marginTop: 3 }}>ID · {user.customerId}</Txt>}
            <Txt style={{ color: 'rgba(253,246,236,0.55)', fontSize: 12, marginTop: 4 }}>{user?.phone}</Txt>
            <Txt style={{ color: 'rgba(253,246,236,0.55)', fontSize: 12 }}>{user?.email}</Txt>
          </View>
        </View>
        {/* NEW: tap to open the CATTERFLY Membership section */}
        <Pressable onPress={() => navigate('/membership')} style={{ marginTop: 18, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(233,201,141,0.5)', backgroundColor: 'rgba(255,255,255,0.1)', paddingLeft: 12, paddingRight: 8, paddingVertical: 7 }}>
          <Award size={13} color={C.goldLight} />
          <Txt style={{ fontSize: 11, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase', color: C.goldLight }}>{membership.tier.name}</Txt>
          <Txt style={{ fontSize: 11, color: 'rgba(253,246,236,0.7)' }}>· {membership.pointsBalance.toLocaleString('en-IN')} pts</Txt>
          <ChevronRight size={13} color="rgba(253,246,236,0.6)" />
        </Pressable>
        {isMember && (
          <View style={{ marginTop: 10, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, backgroundColor: C.goldLight, paddingHorizontal: 14, paddingVertical: 7 }}>
            <Crown size={12} color={C.royalDark} />
            <Txt style={{ fontSize: 11, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase', color: C.royalDark }}>{t('catterflyPlusMember')}</Txt>
          </View>
        )}
        <View style={{ marginTop: 28 }}>
          <OrnamentRule />
        </View>
      </View>

      <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: 16, marginTop: -24 }}>
        <View style={[{ backgroundColor: '#fff', borderRadius: 24, padding: 6 }, shadow(8, C.royalDark, 0.08)]}>
          {groups.map((group, gi) => (
            <View key={group.label} style={gi !== 0 ? { marginTop: 4, paddingTop: 10, borderTopWidth: 1, borderTopColor: gld(0.1) } : undefined}>
              <Txt style={{ paddingHorizontal: 14, paddingTop: 6, paddingBottom: 4, fontSize: 10, fontWeight: '600', letterSpacing: 1.6, textTransform: 'uppercase', color: gld(0.8) }}>{group.label}</Txt>
              {group.items.map(({ icon: Icon, label, to, badge }) => (
                <Pressable key={to} onPress={() => navigate(to)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 13, borderRadius: 16 }}>
                  <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: gld(0.12), alignItems: 'center', justifyContent: 'center' }}>
                    <Icon size={15} color={C.goldDark} strokeWidth={1.5} />
                  </View>
                  <Txt style={{ flex: 1, fontSize: 14, fontWeight: '500' }}>{label}</Txt>
                  {badge === 'plan' && (
                    <View style={{ borderRadius: 999, backgroundColor: plan.isSignature ? C.goldLight : gld(0.14), paddingHorizontal: 9, paddingVertical: 3 }}>
                      <Txt style={{ fontSize: 10, fontWeight: '700', letterSpacing: 0.5, color: plan.isSignature ? C.royalDark : C.goldDark }}>
                        {plan.isSignature ? 'SIGNATURE' : plan.status === 'Expired' ? 'EXPIRED' : 'ESSENTIALS'}
                      </Txt>
                    </View>
                  )}
                  <ChevronRight size={15} color={roy(0.25)} />
                </Pressable>
              ))}
            </View>
          ))}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('logout')}
          onPress={confirmLogout}
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 24, marginBottom: 8, paddingVertical: 15, paddingHorizontal: 18, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(190,65,82,0.24)', backgroundColor: 'rgba(190,65,82,0.08)' }}
        >
          <LogOut size={17} color={C.blush} />
          <Txt style={{ color: C.blush, fontSize: 14, fontWeight: '700', letterSpacing: 0.3 }}>{t('logout')}</Txt>
        </Pressable>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 4 }}>
          <Sparkles size={10} color={ink(0.25)} />
          <Txt style={{ fontSize: 10, letterSpacing: 2, textTransform: 'uppercase', color: ink(0.25) }}>Catterfly</Txt>
          <Sparkles size={10} color={ink(0.25)} />
        </View>
      </View>

      {editOpen && (
        <Sheet visible onClose={() => setEditOpen(false)}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20 }}>
            <View>
              <Txt display style={{ fontSize: 20, fontWeight: '600' }}>{t('profileEditProfile')}</Txt>
              <Txt style={{ fontSize: 11, letterSpacing: 1.4, textTransform: 'uppercase', color: gld(0.7), marginTop: 2 }}>{t('profileYourDetails')}</Txt>
            </View>
            <Pressable onPress={() => setEditOpen(false)} style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }}>
              <X size={16} color={ink(0.5)} />
            </Pressable>
          </View>

          <View style={{ alignItems: 'center', marginBottom: 24 }}>
            <Pressable onPress={pickAvatar} style={{ width: 112, height: 112, borderRadius: 56, backgroundColor: C.goldLight, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
              {avatarDraft ? (
                <Image source={{ uri: avatarDraft }} style={{ width: '100%', height: '100%' }} />
              ) : (
                <Txt display style={{ fontSize: 30, fontWeight: '600', color: C.royalDark }}>{nameDraft.charAt(0)}</Txt>
              )}
              <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(38,5,48,0.55)', paddingVertical: 6, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
                <Camera size={13} color="#fff" />
                <Txt style={{ fontSize: 10, color: '#fff' }}>{t('profileChange')}</Txt>
              </View>
            </Pressable>
          </View>

          <Txt style={{ fontSize: 11, letterSpacing: 1.2, textTransform: 'uppercase', color: ink(0.5), marginBottom: 6 }}>{t('profileName')}</Txt>
          <Field value={nameDraft} onChangeText={setNameDraft} placeholder={t('profileNamePlaceholder')} style={{ marginBottom: 24 }} />

          <Pressable onPress={handleSave} style={{ borderRadius: 12, backgroundColor: C.goldDark, paddingVertical: 14, alignItems: 'center' }}>
            <Txt style={{ color: '#fff', fontSize: 14, fontWeight: '700', letterSpacing: 0.4 }}>{t('profileSaveChanges')}</Txt>
          </Pressable>
        </Sheet>
      )}
    </AppShell>
  );
}