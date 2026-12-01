// LOCATION: src/pages/Settings.tsx — updated Settings page
// Adds category-level notification preferences and customer-facing legal/policy links.
// Keeps the existing language, password, privacy and account settings.
import React, { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Check, ChevronRight, FileText, KeyRound, Languages, ShieldCheck, Sparkles, Trash2, User, ShoppingBag, CreditCard, Tag, Gift, Truck, Camera, Scale, HelpCircle, Lock } from 'lucide-react-native';
import { DeviceEventEmitter, Pressable, View } from 'react-native';
import { AppShell } from '../components/layout';
import { OrnamentRule } from '../components/decor';
import { LANGUAGES, useLanguage, type LanguageCode } from '../contexts/LanguageContext';
import { useNavigate } from '../nav/router';
import { useUser } from '../contexts/UserContext';
import { C, gld, ink, roy, shadow } from '../theme';
import { Toggle, Txt } from '../ui';

const PREF_KEY = 'catterfly.notification-preferences.v1';
const PROMO_CONSENT_KEY = 'catterfly.promotional-photo-consent.v1';
type NotificationPrefs = { orders: boolean; payments: boolean; offers: boolean; rewards: boolean; delivery: boolean };
const DEFAULT_PREFS: NotificationPrefs = { orders: true, payments: true, offers: false, rewards: false, delivery: true };

function ToggleRow({ icon: Icon, label, description, checked, onChange }: { icon: any; label: string; description: string; checked: boolean; onChange: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 13 }}>
      <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: gld(0.12), alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={15} color={C.goldDark} strokeWidth={1.5} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt style={{ fontSize: 14, fontWeight: '500' }}>{label}</Txt>
        <Txt style={{ fontSize: 12, color: ink(0.45), marginTop: 2 }}>{description}</Txt>
      </View>
      <Toggle checked={checked} onChange={onChange} label={label} />
    </View>
  );
}

function NavRow({ icon: Icon, label, value, disabled, destructive, onPress }: { icon: any; label: string; value?: string; disabled?: boolean; destructive?: boolean; onPress?: () => void }) {
  return (
    <Pressable disabled={disabled} onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 13, borderRadius: 16 }}>
      <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: destructive ? 'rgba(184,87,122,0.12)' : gld(0.12) }}>
        <Icon size={15} color={destructive ? C.blush : C.goldDark} strokeWidth={1.5} />
      </View>
      <Txt style={{ flex: 1, fontSize: 14, fontWeight: '500', color: destructive ? C.blush : C.royalDark }}>{label}</Txt>
      {value && <Txt style={{ fontSize: 12, color: ink(0.4), marginRight: 4 }}>{value}</Txt>}
      {!disabled && <ChevronRight size={15} color={roy(0.25)} />}
    </Pressable>
  );
}

const POLICIES = [
  { slug: 'terms-of-use', title: 'Terms of Use', icon: FileText },
  { slug: 'privacy-policy', title: 'Privacy Policy', icon: ShieldCheck },
  { slug: 'return-exchange-policy', title: 'Return and Exchange Policy', icon: ShoppingBag },
  { slug: 'cancellation-policy', title: 'Cancellation Policy', icon: FileText },
  { slug: 'grievance-redressal', title: 'Grievance Redressal', icon: Scale },
  { slug: 'privacy-centre', title: 'Privacy Centre', icon: Lock },
  { slug: 'faqs', title: 'FAQs', icon: HelpCircle },
  { slug: 'customer-consent-photo-usage', title: 'Customer Consent and Photo Usage Policy', icon: Camera },
];

export default function Settings() {
  const navigate = useNavigate();
  const { language, setLanguage, t } = useLanguage();
  const { user } = useUser();
  const [prefs, setPrefs] = useState<NotificationPrefs>(DEFAULT_PREFS);
  const [promoConsent, setPromoConsent] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(PREF_KEY).then((raw) => {
      if (raw) setPrefs({ ...DEFAULT_PREFS, ...JSON.parse(raw) });
    }).catch(() => {});
    AsyncStorage.getItem(PROMO_CONSENT_KEY).then((raw) => setPromoConsent(raw === 'true')).catch(() => {});
  }, []);

  const updatePref = (key: keyof NotificationPrefs) => {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    AsyncStorage.setItem(PREF_KEY, JSON.stringify(next)).catch(() => {});
    DeviceEventEmitter.emit('catterfly.notification-preferences.changed', next);
  };

  const updatePromoConsent = (value: boolean) => {
    setPromoConsent(value);
    AsyncStorage.setItem(PROMO_CONSENT_KEY, String(value)).catch(() => {});
    AsyncStorage.setItem('catterfly.promotional-photo-consent.audit.v1', JSON.stringify({ customerId: user.customerId || 'unassigned', accepted: value, policyVersion: 'CATTERFLY-PROMO-PHOTO-v1.0', changedAt: Date.now() })).catch(() => {});
  };

  const handleLanguageSelect = (code: LanguageCode) => {
    if (code === language) return;
    setLanguage(code);
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 1800);
  };

  return (
    <AppShell scroll header={null}>
      <View style={{ backgroundColor: C.royal, paddingTop: 48, paddingHorizontal: 20, paddingBottom: 40, borderBottomLeftRadius: 40, borderBottomRightRadius: 40, overflow: 'hidden' }}>
        <View style={{ position: 'absolute', top: -40, right: -40, width: 160, height: 160, borderRadius: 80, backgroundColor: 'rgba(233,201,141,0.15)' }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Pressable onPress={() => navigate(-1)} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' }}>
            <Txt style={{ color: '#fdf6ec', fontSize: 18 }}>‹</Txt>
          </Pressable>
          <View>
            <Txt display style={{ color: '#fdf6ec', fontSize: 20, fontWeight: '600' }}>{t('settings')}</Txt>
            <Txt style={{ color: 'rgba(253,246,236,0.55)', fontSize: 11, letterSpacing: 1.4, textTransform: 'uppercase', marginTop: 2 }}>{t('settingsSubtitle')}</Txt>
          </View>
        </View>
        <View style={{ marginTop: 28 }}><OrnamentRule /></View>
      </View>

      <View style={{ paddingHorizontal: 20, paddingTop: 16, marginTop: -24, gap: 16, paddingBottom: 24 }}>
        {/* Existing language settings retained */}
        <View style={[{ backgroundColor: '#fff', borderRadius: 24, padding: 20 }, shadow(8, C.royalDark, 0.08)]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 6 }}>
            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: gld(0.12), alignItems: 'center', justifyContent: 'center' }}><Languages size={15} color={C.goldDark} strokeWidth={1.5} /></View>
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Txt style={{ fontSize: 14, fontWeight: '600' }}>{t('language')}</Txt>
              {justSaved && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Check size={11} color={C.goldDark} strokeWidth={2.5} /><Txt style={{ fontSize: 10, letterSpacing: 1, textTransform: 'uppercase', color: C.goldDark }}>{t('languageSaved')}</Txt></View>}
            </View>
          </View>
          <Txt style={{ fontSize: 12, color: ink(0.5), lineHeight: 18, marginLeft: 48, marginBottom: 16 }}>{t('languageDescription')}</Txt>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {LANGUAGES.map(({ code, label, nativeLabel }) => {
              const active = language === code;
              return <Pressable key={code} onPress={() => handleLanguageSelect(code)} style={{ flex: 1, borderRadius: 16, paddingVertical: 16, alignItems: 'center', backgroundColor: active ? C.goldDark : '#fff', borderWidth: 1, borderColor: active ? C.goldDark : gld(0.2) }}>
                {active && <View style={{ position: 'absolute', top: 8, right: 8, width: 16, height: 16, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center' }}><Check size={10} color="#fff" strokeWidth={3} /></View>}
                <Txt display style={{ fontSize: 17, fontWeight: '600', color: active ? '#fff' : C.royalDark }}>{nativeLabel}</Txt>
                <Txt style={{ fontSize: 10, letterSpacing: 1.2, textTransform: 'uppercase', marginTop: 4, color: active ? 'rgba(255,255,255,0.7)' : ink(0.4) }}>{language === 'ta' ? (code === 'ta' ? 'தமிழ்' : 'ஆங்கிலம்') : label}</Txt>
              </Pressable>;
            })}
          </View>
        </View>

        <View style={[{ backgroundColor: '#fff', borderRadius: 24, padding: 6 }, shadow(8, C.royalDark, 0.08)]}>
          <Txt style={{ paddingHorizontal: 14, paddingTop: 10, paddingBottom: 4, fontSize: 10, fontWeight: '600', letterSpacing: 1.6, textTransform: 'uppercase', color: gld(0.8) }}>Notification preferences</Txt>
          <ToggleRow icon={ShoppingBag} label="Order notifications" description="Order received, confirmed and stitching progress" checked={prefs.orders} onChange={() => updatePref('orders')} />
          <ToggleRow icon={CreditCard} label="Payment notifications" description="Payment confirmations, failures and refunds" checked={prefs.payments} onChange={() => updatePref('payments')} />
          <ToggleRow icon={Tag} label="Offers and promotions" description="Sales, discounts and special offers" checked={prefs.offers} onChange={() => updatePref('offers')} />
          <ToggleRow icon={Gift} label="Rewards and referral notifications" description="Points earned, rewards and referral credits" checked={prefs.rewards} onChange={() => updatePref('rewards')} />
          <ToggleRow icon={Truck} label="Delivery updates" description="Dispatch, out-for-delivery and delivery status" checked={prefs.delivery} onChange={() => updatePref('delivery')} />
        </View>

        <View style={[{ backgroundColor: '#fff', borderRadius: 24, padding: 6 }, shadow(8, C.royalDark, 0.08)]}>
          <Txt style={{ paddingHorizontal: 14, paddingTop: 10, paddingBottom: 4, fontSize: 10, fontWeight: '600', letterSpacing: 1.6, textTransform: 'uppercase', color: gld(0.8) }}>Legal and policies</Txt>
          <Txt style={{ paddingHorizontal: 14, paddingBottom: 8, fontSize: 12, lineHeight: 18, color: ink(0.48) }}>Review CATTERFLY's customer-facing terms, policies and privacy information.</Txt>
          {POLICIES.map(({ slug, title, icon }) => <NavRow key={slug} icon={icon} label={title} onPress={() => navigate(slug === 'faqs' ? '/help-support' : slug === 'privacy-centre' ? '/privacy-settings' : `/legal/${slug}`)} />)}
          <View style={{ marginHorizontal: 12, marginTop: 8, marginBottom: 8, padding: 13, borderRadius: 14, backgroundColor: '#F8F4EC' }}>
            <Txt style={{ fontSize: 12, fontWeight: '600', color: C.royalDark }}>Promotional photo consent</Txt>
            <Txt style={{ fontSize: 11, lineHeight: 17, color: ink(0.55), marginTop: 4, marginBottom: 10 }}>This is optional and separate from service-related photo collection. You can withdraw it at any time.</Txt>
            <Toggle checked={promoConsent} onChange={() => updatePromoConsent(!promoConsent)} label="Allow promotional use of my photos" />
            <Txt style={{ fontSize: 10, color: ink(0.4), marginTop: 7 }}>Your preference is stored on this device in this app build. For an auditable account-wide record, connect this control to the customer consent API.</Txt>
          </View>
        </View>

        {/* Existing privacy/account settings retained */}
        <View style={[{ backgroundColor: '#fff', borderRadius: 24, padding: 6 }, shadow(8, C.royalDark, 0.08)]}>
          <Txt style={{ paddingHorizontal: 14, paddingTop: 10, paddingBottom: 4, fontSize: 10, fontWeight: '600', letterSpacing: 1.6, textTransform: 'uppercase', color: gld(0.8) }}>{t('privacy')}</Txt>
          <NavRow icon={KeyRound} label={t('changePassword')} onPress={() => navigate('/change-password')} />
          <NavRow icon={ShieldCheck} label={t('privacySettings')} onPress={() => navigate('/privacy-settings')} />
          <View style={{ marginTop: 4, paddingTop: 10, borderTopWidth: 1, borderTopColor: gld(0.1) }}>
            <Txt style={{ paddingHorizontal: 14, paddingTop: 6, paddingBottom: 4, fontSize: 10, fontWeight: '600', letterSpacing: 1.6, textTransform: 'uppercase', color: gld(0.8) }}>{t('account')}</Txt>
            <NavRow icon={User} label={t('appVersion')} value="1.0.0" disabled />
            <NavRow icon={Trash2} label={t('deleteAccount')} destructive />
          </View>
        </View>

        <View style={{ marginHorizontal: 4, padding: 14, borderRadius: 16, backgroundColor: '#F4EFE5' }}>
          <Txt style={{ fontSize: 12, fontWeight: '600', color: C.royalDark }}>Internal confidentiality and NDAs</Txt>
          <Txt style={{ fontSize: 11, lineHeight: 17, color: ink(0.55), marginTop: 4 }}>CATTERFLY's employee, representative and vendor confidentiality duties and any internal NDAs are maintained separately from these customer-facing policies. An NDA does not replace customer privacy notices or consent.</Txt>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 4 }}><Sparkles size={10} color={ink(0.25)} /><Txt style={{ fontSize: 10, letterSpacing: 2, textTransform: 'uppercase', color: ink(0.25) }}>Catterfly</Txt><Sparkles size={10} color={ink(0.25)} /></View>
      </View>
    </AppShell>
  );
}
