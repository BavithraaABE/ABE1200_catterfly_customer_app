// LOCATION: src/pages/ChangePassword.tsx   (REPLACE the existing file)
import React, { useMemo, useState } from 'react';
import { ReauthSheet } from '../components/ReauthSheet';
import { useAuth } from '../contexts/AuthContext';
import { Check, Eye, EyeOff, KeyRound, ShieldAlert } from 'lucide-react-native';
import { Pressable, TextInput, View } from 'react-native';
import { Page } from '../components/layout';
import { useLanguage } from '../contexts/LanguageContext';
import { C, fontFor, ink, roy } from '../theme';
import { Button, Card, Toggle, Txt } from '../ui';

type Strength = 'weak' | 'medium' | 'strong' | null;
function getStrength(password: string): Strength {
  if (!password) return null;
  let score = 0;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  if (score <= 1) return 'weak';
  if (score <= 2) return 'medium';
  return 'strong';
}

function PasswordField({ label, placeholder, value, onChange, visible, onToggleVisible }: { label: string; placeholder: string; value: string; onChange: (v: string) => void; visible: boolean; onToggleVisible: () => void }) {
  return (
    <View>
      <Txt style={{ fontSize: 11, fontWeight: '600', letterSpacing: 1, textTransform: 'uppercase', color: ink(0.5), marginBottom: 6 }}>{label}</Txt>
      <View style={{ position: 'relative' }}>
        <TextInput
          secureTextEntry={!visible}
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor={ink(0.35)}
          style={{ borderWidth: 1, borderColor: roy(0.1), borderRadius: 12, paddingLeft: 12, paddingRight: 40, paddingVertical: 10, fontSize: 14, fontFamily: fontFor(400, false), color: C.royalDark }}
        />
        <Pressable onPress={onToggleVisible} style={{ position: 'absolute', right: 12, top: 0, bottom: 0, justifyContent: 'center' }}>
          {visible ? <EyeOff size={15} color={ink(0.35)} /> : <Eye size={15} color={ink(0.35)} />}
        </Pressable>
      </View>
    </View>
  );
}

export default function ChangePassword() {
  const { t } = useLanguage();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [logoutOtherDevices, setLogoutOtherDevices] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [reauthOpen, setReauthOpen] = useState(false);
  const { needsReauth } = useAuth();
  const strength = useMemo(() => getStrength(newPassword), [newPassword]);
  const strengthMeta: Record<Exclude<Strength, null>, { label: string; color: string; width: number }> = {
    weak: { label: t('passwordStrengthWeak'), color: C.blush, width: 1 / 3 },
    medium: { label: t('passwordStrengthMedium'), color: C.goldDark, width: 2 / 3 },
    strong: { label: t('passwordStrengthStrong'), color: C.emerald, width: 1 },
  };
  const canSubmit = currentPassword.length > 0 && newPassword.length >= 8 && confirmPassword.length > 0 && !saving;

  const applyChange = () => {
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      setSaved(true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setSaved(false), 2200);
    }, 700);
  };

  // Sensitive action: stay logged in, but ask for a fresh OTP if the last verification is older than 5 minutes.
  const handleSubmit = () => {
    setError('');
    if (newPassword.length < 8) return setError(t('passwordTooShortError'));
    if (newPassword !== confirmPassword) return setError(t('passwordMismatchError'));
    if (needsReauth()) return setReauthOpen(true);
    applyChange();
  };

  return (
    <Page title={t('changePassword')} contentStyle={{ paddingHorizontal: 20, paddingTop: 6, paddingBottom: 40 }}>
      <Txt style={{ fontSize: 12, color: ink(0.5), lineHeight: 18, marginBottom: 20 }}>{t('changePasswordSubtitle')}</Txt>
      <Card style={{ gap: 16 }}>
        <PasswordField label={t('currentPasswordLabel')} placeholder={t('currentPasswordPlaceholder')} value={currentPassword} onChange={setCurrentPassword} visible={showCurrent} onToggleVisible={() => setShowCurrent((v) => !v)} />
        <View style={{ paddingTop: 8, borderTopWidth: 1, borderTopColor: 'rgba(169,124,63,0.1)' }}>
          <PasswordField label={t('newPasswordLabel')} placeholder={t('newPasswordPlaceholder')} value={newPassword} onChange={setNewPassword} visible={showNew} onToggleVisible={() => setShowNew((v) => !v)} />
          {newPassword.length > 0 && strength && (
            <View style={{ marginTop: 8 }}>
              <View style={{ height: 6, borderRadius: 3, backgroundColor: roy(0.1), overflow: 'hidden' }}>
                <View style={{ height: '100%', width: `${strengthMeta[strength].width * 100}%`, backgroundColor: strengthMeta[strength].color, borderRadius: 3 }} />
              </View>
              <Txt style={{ fontSize: 10, color: ink(0.45), marginTop: 4 }}>{strengthMeta[strength].label}</Txt>
            </View>
          )}
          <Txt style={{ fontSize: 11, color: ink(0.4), lineHeight: 16, marginTop: 8 }}>{t('passwordRulesHint')}</Txt>
        </View>
        <PasswordField label={t('confirmPasswordLabel')} placeholder={t('confirmPasswordPlaceholder')} value={confirmPassword} onChange={setConfirmPassword} visible={showNew} onToggleVisible={() => setShowNew((v) => !v)} />
        {error ? (
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8, backgroundColor: 'rgba(184,87,122,0.08)', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 }}>
            <ShieldAlert size={14} color={C.blush} style={{ marginTop: 1 }} />
            <Txt style={{ fontSize: 12, color: C.blush, flex: 1 }}>{error}</Txt>
          </View>
        ) : null}
      </Card>

      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 16 }}>
        <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(212,166,97,0.12)', alignItems: 'center', justifyContent: 'center' }}>
          <KeyRound size={15} color={C.goldDark} strokeWidth={1.5} />
        </View>
        <View style={{ flex: 1 }}>
          <Txt style={{ fontSize: 14, fontWeight: '500' }}>{t('logoutOtherDevices')}</Txt>
          <Txt style={{ fontSize: 12, color: ink(0.45), marginTop: 2 }}>{t('logoutOtherDevicesDesc')}</Txt>
        </View>
        <Toggle checked={logoutOtherDevices} onChange={() => setLogoutOtherDevices((v) => !v)} label={t('logoutOtherDevices')} />
      </Card>

      <Button fullWidth style={{ marginTop: 20 }} disabled={!canSubmit} onPress={handleSubmit}>{saving ? '…' : t('updatePasswordButton')}</Button>
      {saved && (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 10 }}>
          <Check size={13} color={C.goldDark} strokeWidth={2.5} />
          <Txt style={{ fontSize: 12, color: C.goldDark, fontWeight: '500' }}>{t('passwordUpdated')}</Txt>
        </View>
      )}
      <ReauthSheet visible={reauthOpen} onCancel={() => setReauthOpen(false)} onSuccess={() => { setReauthOpen(false); applyChange(); }} />
    </Page>
  );
}