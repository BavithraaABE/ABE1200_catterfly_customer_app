// LOCATION: src/components/ReauthSheet.tsx   (NEW file — add it, nothing to replace)
//
// Re-authentication bottom sheet for sensitive actions (change mobile number, payment details,
// password...). The customer stays logged in; they just prove it's them with a fresh OTP.
//
// Usage:
//   const { needsReauth } = useAuth();
//   const [reauth, setReauth] = useState(false);
//   const onSave = () => (needsReauth() ? setReauth(true) : doSensitiveThing());
//   <ReauthSheet visible={reauth} onSuccess={() => { setReauth(false); doSensitiveThing(); }} onCancel={() => setReauth(false)} />
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, TextInput, View } from 'react-native';
import { Button, Txt } from '../ui';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { C, fontFor } from '../theme';

export function ReauthSheet({ visible, onSuccess, onCancel }: { visible: boolean; onSuccess: () => void; onCancel: () => void }) {
  const { loginMethod, phone, sendReauthOtp, verifyReauthOtp, reauthWithGoogle } = useAuth();
  const { t } = useLanguage();
  const [otp, setOtp] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const isGoogle = loginMethod === 'google';

  // send a fresh OTP each time the sheet opens
  useEffect(() => {
    if (!visible) return;
    setOtp('');
    setError(null);
    if (!isGoogle) sendReauthOtp().catch(() => setError(t('otpError')));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const confirm = async () => {
    setBusy(true);
    setError(null);
    try {
      if (isGoogle) {
        await reauthWithGoogle();
        onSuccess();
      } else if (await verifyReauthOtp(otp.trim())) {
        onSuccess();
      } else {
        setError(t('otpError'));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCancel}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' }} onPress={onCancel}>
        <Pressable onPress={() => {}} style={{ backgroundColor: '#FDF6EC', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 36 }}>
          <Txt display style={{ fontSize: 18, fontWeight: '700', textAlign: 'center' }}>{t('otpEnterCode')}</Txt>
          {!isGoogle ? (
            <>
              <Txt style={{ fontSize: 12.5, color: 'rgba(38,5,48,0.6)', textAlign: 'center', marginTop: 6 }}>
                {t('otpSubtitle')}{phone ? ` (+91 ••••••${phone.slice(-4)})` : ''}
              </Txt>
              <TextInput
                value={otp}
                onChangeText={(v) => setOtp(v.replace(/\D/g, '').slice(0, 6))}
                keyboardType="number-pad"
                maxLength={6}
                placeholder={t('otpPlaceholder')}
                placeholderTextColor="rgba(59,10,69,0.3)"
                style={{
                  marginTop: 18,
                  textAlign: 'center',
                  fontFamily: fontFor(700, false),
                  fontSize: 22,
                  letterSpacing: 10,
                  color: C.royalDark,
                  borderWidth: 1.5,
                  borderColor: error ? '#c0392b' : 'rgba(212,166,97,0.5)',
                  borderRadius: 14,
                  paddingVertical: 12,
                }}
              />
            </>
          ) : null}
          {error ? <Txt style={{ color: '#c0392b', fontSize: 12, marginTop: 8, textAlign: 'center' }}>{error}</Txt> : null}
          <View style={{ marginTop: 20 }}>
            <Button fullWidth disabled={busy || (!isGoogle && otp.length < 6)} onPress={confirm}>
              {busy ? '…' : isGoogle ? t('loginContinueGoogle') : t('otpVerifyButton')}
            </Button>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}