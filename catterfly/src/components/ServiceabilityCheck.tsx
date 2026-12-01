import React, { useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import * as Location from 'expo-location';
import { CheckCircle2, LocateFixed, XCircle } from 'lucide-react-native';
import { useServiceability } from '../contexts/ServiceabilityContext';
import { useLanguage } from '../contexts/LanguageContext';
import { C, gld, ink } from '../theme';
import { Field, Txt } from '../ui';

export function ServiceabilityCheck() {
  const { pincode, checkPincode, status } = useServiceability();
  const { t, language } = useLanguage();
  const ta = language === 'ta';
  const [locating, setLocating] = useState(false);
  const [detected, setDetected] = useState<string | null>(null); // e.g. "Vellore, Tamil Nadu · 632001"
  const [note, setNote] = useState<string | null>(null); // GPS problem message (permission denied, no PIN found…)

  const copy = {
    gps: ta ? 'என் தற்போதைய இடத்தைப் பயன்படுத்து' : 'Use my current location',
    locating: ta ? 'உங்கள் இடத்தைக் கண்டறிகிறது…' : 'Finding your location…',
    or: ta ? 'அல்லது கைமுறையாக சரிபார்க்கவும்' : 'or check manually',
    detected: ta ? 'கண்டறியப்பட்ட இடம்' : 'Detected location',
    denied: ta
      ? 'இட அனுமதி மறுக்கப்பட்டது. கீழே உங்கள் டெலிவரி பின்கோடை உள்ளிடவும்.'
      : 'Location permission was denied. Please enter your delivery PIN code below.',
    noPin: ta
      ? 'உங்கள் பின்கோடை கண்டறிய முடியவில்லை. கீழே உள்ளிடவும்.'
      : "We couldn't read a PIN code for your location. Please enter it below.",
    failed: ta
      ? 'உங்கள் இடத்தைப் பெற முடியவில்லை. GPS ஐ இயக்கி மீண்டும் முயற்சிக்கவும் அல்லது பின்கோடை உள்ளிடவும்.'
      : "We couldn't get your location. Turn on GPS and try again, or enter your PIN code.",
  };

  const useCurrentLocation = async () => {
    setNote(null);
    setDetected(null);
    setLocating(true);
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== 'granted') {
        setNote(copy.denied);
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const [place] = await Location.reverseGeocodeAsync({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
      const pin = (place?.postalCode ?? '').replace(/\D/g, '').slice(0, 6);
      if (pin.length !== 6) {
        setNote(copy.noPin);
        return;
      }
      const where = [place?.city ?? place?.subregion ?? place?.district, place?.region].filter(Boolean).join(', ');
      setDetected(`${where ? where + ' · ' : ''}${pin}`);
      checkPincode(pin); // same check as manual entry -> sets status
    } catch {
      setNote(copy.failed);
    } finally {
      setLocating(false);
    }
  };

  return (
    <View>
      <Pressable
        onPress={useCurrentLocation}
        disabled={locating}
        accessibilityRole="button"
        accessibilityLabel={copy.gps}
        style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, borderRadius: 999, borderWidth: 1.5, borderColor: gld(0.8), backgroundColor: '#fff', paddingVertical: 14, opacity: locating ? 0.7 : 1 }}
      >
        {locating ? <ActivityIndicator size="small" color={C.goldDark} /> : <LocateFixed size={18} color={C.royal} />}
        <Txt style={{ fontSize: 14, fontWeight: '700', color: C.royal }}>{locating ? copy.locating : copy.gps}</Txt>
      </Pressable>

      {detected && (
        <Txt style={{ fontSize: 11.5, color: ink(0.55), textAlign: 'center', marginTop: 8 }}>
          {copy.detected}: <Txt style={{ fontWeight: '700', color: C.royalDark }}>{detected}</Txt>
        </Txt>
      )}
      {note && <Txt style={{ fontSize: 11.5, color: C.blush, textAlign: 'center', marginTop: 8, lineHeight: 16 }}>{note}</Txt>}

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 18 }}>
        <View style={{ flex: 1, height: 1, backgroundColor: ink(0.1) }} />
        <Txt style={{ fontSize: 10.5, color: ink(0.4), letterSpacing: 0.6 }}>{copy.or}</Txt>
        <View style={{ flex: 1, height: 1, backgroundColor: ink(0.1) }} />
      </View>

      <Txt style={{ fontSize: 12, color: ink(0.5), marginBottom: 6 }}>{t('serviceabilityPincodeLabel')}</Txt>
      <Field
        value={pincode}
        onChangeText={(v) => {
          setDetected(null);
          setNote(null);
          checkPincode(v.replace(/\D/g, '').slice(0, 6));
        }}
        placeholder={t('serviceabilityPincodePlaceholder')}
        keyboardType="number-pad"
        maxLength={6}
      />

      {status === 'checking' && <Txt style={{ fontSize: 12, color: ink(0.4), marginTop: 12 }}>{t('serviceabilityChecking')}</Txt>}
      {status === 'serviceable' && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 }}>
          <CheckCircle2 size={16} color={C.emerald} />
          <Txt style={{ fontSize: 14, color: C.emerald }}>{t('serviceabilityServiceable')}</Txt>
        </View>
      )}
      {status === 'unserviceable' && pincode.length === 6 && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 }}>
          <XCircle size={16} color={C.blush} />
          <Txt style={{ fontSize: 14, color: C.blush }}>{t('serviceabilityUnserviceable')}</Txt>
        </View>
      )}
    </View>
  );
}