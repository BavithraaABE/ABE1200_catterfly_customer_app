// LOCATION: src/pages/Serviceability.tsx   (REPLACE the existing file)
// CHANGE: shows Admin-managed tailoring availability + delivery timeline. When tailoring is full / paused the "Made-to-Measure Atelier" option is
//         disabled with an explanation while "Order Material Only" stays available (material-only never depends on tailoring capacity).
//         Garments with no material-only option (kurti / blouse designs) cannot continue to stitching while tailoring is unavailable.
// CHANGE: a checked-but-unserviceable PIN can still continue to Measurement Choice (Case B: Self Measurement / Video Call only);
//         material-only delivery still needs a serviceable PIN.
// CHANGE: the location check is now <ServiceabilityCheck> — "Use my current location" (GPS) or manual PIN-code check.
// CHANGE: for Chudi materials, after the pincode check the customer picks
//         "Order Material Only" (-> checkout & pay) or "Made-to-Measure Atelier" (-> Custom Chudi flow).
//         A custom-built Chudi (already designed in the Custom Chudi flow) skips that choice: it is always stitched,
//         so it just continues to measurements -> order review -> checkout.
//         Other categories keep the old single Continue button.
import React from 'react';
import { ArrowRight, MapPin, Package, Scissors } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { Page } from '../components/layout';
import { ServiceabilityCheck } from '../components/ServiceabilityCheck';
import { useServiceability } from '../contexts/ServiceabilityContext';
import { useCart } from '../contexts/CartContext';
import { useTailoring } from '../contexts/TailoringCapacityContext';
import { TailoringAvailabilityCard } from '../components/TailoringAvailability';
import { useLanguage } from '../contexts/LanguageContext';
import { useNavigate } from '../nav/router';
import { C, gld, ink, roy } from '../theme';
import { Button, Silk, Txt } from '../ui';

export default function Serviceability() {
  const navigate = useNavigate();
  const { status, serviceAreas, serviceChecked } = useServiceability();
  const { selectedDesign, setOrderMode, setMeasurementOption } = useCart();
  const { t, language } = useLanguage();
  const { tailoringFor, status: tailoringStatus, refresh: refreshTailoring } = useTailoring();
  const tailoring = tailoringFor((selectedDesign?.category ?? 'chudi').toLowerCase());
  const canStitch = tailoring.canStitch;
  // built from the admin service areas, so nothing here needs editing when new districts are added
  const places = Array.from(new Set(serviceAreas.filter((a) => a.active).map((a) => (language === 'ta' && a.cityTa ? a.cityTa : a.city)))).join(', ');
  const subheading = !places ? t('serviceabilitySubheading') : language === 'ta' ? `நாங்கள் தற்போது ${places} பகுதியில் சேவை செய்கிறோம்` : `We currently serve ${places}`;

  // Catalogue chudi materials get the material-only / atelier choice. A chudi the customer already customised does not.
  const isChudi = selectedDesign?.category === 'Chudi' && !selectedDesign.isCustom;
  const ready = status === 'serviceable';
  const ta = language === 'ta';
  const copy = {
    heading: ta ? 'உங்கள் ஆர்டரை எப்படி பெற விரும்புகிறீர்கள்?' : 'How would you like to receive it?',
    matTitle: ta ? 'துணி மட்டும் ஆர்டர் செய்ய' : 'Order Material Only',
    matSub: ta ? 'தைக்காத துணி செட் · உடனடி செக்அவுட் & பணம் செலுத்துதல்' : 'Unstitched fabric set · quick checkout & pay',
    stTitle: ta ? 'மேட்-டு-மெஷர் அட்லியே' : 'Made-to-Measure Atelier',
    stSub: ta ? 'எங்கள் மாஸ்டர் தையல்காரர்கள் உங்கள் அளவுக்கு ஏற்ப தைப்பார்கள்' : 'Tailored by our master artisans to your exact measurements',
    stTag: ta ? 'தனிப்பயன் தையல்' : 'BESPOKE TAILORING',
  };
  const orderMaterial = () => {
    setOrderMode('material');
    setMeasurementOption(null);
    navigate('/checkout');
  };
  const orderStitched = () => {
    setOrderMode('stitch');
    // Chudi customers first confirm the garment pattern details, then continue to measurements.
    navigate('/customize/chudi');
  };

  return (
    <Page title={t('serviceabilityTitle')} contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32 }}>
      {selectedDesign && <Txt style={{ fontSize: 12, color: ink(0.5), marginBottom: 16 }}>{t('serviceabilityOrdering')} {selectedDesign.name}</Txt>}
      <Silk style={{ borderRadius: 20, paddingVertical: 24, paddingHorizontal: 20, alignItems: 'center' }}>
        <MapPin size={26} color={C.goldLight} />
        <Txt display style={{ color: '#fdf6ec', fontSize: 17, marginTop: 8 }}>{t('serviceabilityHeading')}</Txt>
        <Txt style={{ color: 'rgba(253,246,236,0.6)', fontSize: 12, marginTop: 4 }}>{subheading}</Txt>
      </Silk>

      {/* GPS / current location  or  manual PIN-code service-area check */}
      <View style={{ marginTop: 24 }}>
        <ServiceabilityCheck />
      </View>

      {/* Tailoring availability + delivery timeline (Admin-managed) */}
      <View style={{ marginTop: 20 }}>
        <TailoringAvailabilityCard
          info={tailoring}
          loading={tailoringStatus === 'loading'}
          onBuyMaterial={isChudi && ready ? orderMaterial : undefined}
          onRetry={() => void refreshTailoring()}
        />
      </View>

      {isChudi ? (
        <View style={{ marginTop: 28, gap: 12 }}>
          <Txt style={{ fontSize: 12, color: ink(0.5), letterSpacing: 0.4 }}>{copy.heading}</Txt>

          <Pressable
            disabled={!ready}
            onPress={orderMaterial}
            style={{ opacity: ready ? 1 : 0.45, flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 18, borderWidth: 1.5, borderColor: gld(0.7), backgroundColor: '#fff', padding: 16 }}
          >
            <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: roy(0.07), alignItems: 'center', justifyContent: 'center' }}>
              <Package size={20} color={C.royal} strokeWidth={1.6} />
            </View>
            <View style={{ flex: 1 }}>
              <Txt style={{ fontSize: 15, fontWeight: '700', color: C.royal }}>{copy.matTitle}</Txt>
              <Txt style={{ fontSize: 11.5, color: ink(0.55), marginTop: 2, lineHeight: 16 }}>{copy.matSub}</Txt>
            </View>
            <ArrowRight size={18} color={C.goldDark} />
          </Pressable>

          <Pressable disabled={!serviceChecked || !canStitch} onPress={orderStitched} style={{ opacity: serviceChecked && canStitch ? 1 : 0.45 }}>
            <Silk style={{ borderRadius: 18, padding: 16, borderWidth: 1.5, borderColor: C.gold }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(233,201,141,0.16)', borderWidth: 1, borderColor: gld(0.6), alignItems: 'center', justifyContent: 'center' }}>
                  <Scissors size={20} color={C.goldLight} strokeWidth={1.6} />
                </View>
                <View style={{ flex: 1 }}>
                  <Txt style={{ fontSize: 9.5, fontWeight: '700', letterSpacing: 1.6, color: C.gold }}>{copy.stTag}</Txt>
                  <Txt display style={{ fontSize: 16, fontWeight: '600', color: '#fdf6ec', marginTop: 2 }}>{copy.stTitle}</Txt>
                  <Txt style={{ fontSize: 11.5, color: 'rgba(253,246,236,0.7)', marginTop: 3, lineHeight: 16 }}>{copy.stSub}</Txt>
                </View>
                <ArrowRight size={18} color={C.goldLight} />
              </View>
            </Silk>
          </Pressable>

          {!serviceChecked && <Txt style={{ fontSize: 11.5, color: ink(0.4), textAlign: 'center' }}>{ta ? 'தொடர பின்கோடை சரிபார்க்கவும்' : 'Check your delivery location to continue'}</Txt>}
          {serviceChecked && !ready && <Txt style={{ fontSize: 11.5, color: ink(0.5), textAlign: 'center', lineHeight: 17 }}>{ta ? 'துணி மட்டும் டெலிவரிக்கு சேவை உள்ள பின்கோடு தேவை. தையலுக்கு சுய அளவீடு அல்லது வீடியோ கால் உதவி கிடைக்கும்.' : 'Material-only delivery needs a serviceable PIN code. Tailoring is still available with Self Measurement or Video Call Assistance.'}</Txt>}
        </View>
      ) : (
        <Button
          fullWidth
          style={{ marginTop: 32 }}
          disabled={!serviceChecked || !canStitch}
          onPress={() => {
            if (selectedDesign?.category === 'Chudi') setOrderMode('stitch'); // custom chudi = made-to-measure
            navigate('/measurement-choice');
          }}
        >
          {t('serviceabilityContinue')}
        </Button>
      )}
    </Page>
  );
}