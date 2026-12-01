// LOCATION: src/pages/MeasurementChoice.tsx   (REPLACE the existing file)
// CHANGE (criterion 16 · per-item measurement): confirming / un-confirming a saved profile here also binds / clears it on the item being ordered (CartContext.setItemMeasurement).
// CHANGE: CHECK SERVICEABILITY first (GPS / current location or manual PIN check), THEN:
//         CASE A (serviceable + Representative NDA agreed): Self Measurement · Book a Representative · Video Call Assistance
//         CASE B (not serviceable): Self Measurement · Video Call Assistance + the "Representative service unavailable" message.
//         Applies to every entry into this page (Custom Chudi / Kurti flows included).
// CHANGE (Measurement Profile requirements): only APPROVED measurements can be picked here; each row shows source + version.
import React, { useState } from 'react';
import { CalendarClock, Check, ChevronRight, UserCheck, Video } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { Page } from '../components/layout';
import { MeasurementConfirmSheet } from '../components/MeasurementConfirmSheet';
import { AppointmentsButton, AppointmentsSheet, useAppointmentGroups } from '../components/AppointmentsSheet';
import { ServiceabilityCheck } from '../components/ServiceabilityCheck';
import { RepresentativeUnavailable } from '../components/RepresentativeUnavailable';
import { useServiceability } from '../contexts/ServiceabilityContext';
import { useMeasurement } from '../contexts/MeasurementContext';
import { useCart } from '../contexts/CartContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useNavigate } from '../nav/router';
import { C, ink } from '../theme';
import { GARMENT_ORDER, garmentInfo } from '../data/measurementFields';
import type { Measurement } from '../types';
import { Button, Card, IconCircle, Txt } from '../ui';
import { isUsable, sourceLabel } from '../lib/measurementSource';

export default function MeasurementChoice() {
  const navigate = useNavigate();
  const { savedMeasurements, confirmedMeasurements, confirmMeasurement, unconfirmMeasurement } = useMeasurement();
  const { setMeasurementOption, selectedDesign, setItemMeasurement } = useCart(); // setItemMeasurement = NEW: bind the profile to THIS item
  const [toConfirm, setToConfirm] = useState<Measurement | null>(null);
  const { t, language } = useLanguage();
  const [showAppts, setShowAppts] = useState(false);
  const { upcoming } = useAppointmentGroups();
  const { serviceChecked, representativeAvailable, pincode } = useServiceability();
  const [editingLocation, setEditingLocation] = useState(false);
  const ta = language === 'ta';

  // Case A shows all three; Case B drops the Representative option (it is never rendered for unsupported PINs).
  const options = [
    {
      key: 'self',
      show: true,
      icon: UserCheck,
      title: ta ? t('optionMeasureHome') : 'Self Measurement',
      desc: t('optionMeasureHomeDesc'),
      action: () => {
        setMeasurementOption('self');
        navigate('/self-measurement', { state: { forOrder: true } });
      },
    },
    {
      key: 'representative',
      show: representativeAvailable,
      icon: CalendarClock,
      title: ta ? t('optionBookMeasurement') : 'Book a Representative',
      desc: t('optionBookMeasurementDesc'),
      action: () => {
        setMeasurementOption('book');
        navigate('/book-measurement'); // BookMeasurement re-checks the same rule, so it cannot be reached around this screen
      },
    },
    {
      key: 'video',
      show: true,
      icon: Video,
      title: t('optionVideoCallAssist'),
      desc: t('optionVideoCallAssistDesc'),
      action: () => {
        setMeasurementOption('self');
        navigate('/video-call-measurement', { state: { forOrder: true } });
      },
    },
  ].filter((o) => o.show);

  // STEP 1 — CHECK SERVICEABILITY. No measurement-assistance option is shown until a delivery location has been checked.
  if (!serviceChecked || editingLocation) {
    return (
      <Page title={t('measurementChoiceTitle')} contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32 }}>
        <Txt display style={{ fontSize: 18, fontWeight: '700', color: C.royal }}>{t('serviceabilityHeading')}</Txt>
        <Txt style={{ fontSize: 12.5, color: ink(0.55), lineHeight: 18, marginTop: 6, marginBottom: 20 }}>
          Confirm your delivery location first. We will then show the measurement options available at your address.
        </Txt>
        <ServiceabilityCheck />
        {editingLocation && (
          <Button fullWidth style={{ marginTop: 22 }} disabled={!serviceChecked} onPress={() => setEditingLocation(false)}>
            Continue
          </Button>
        )}
      </Page>
    );
  }

  return (
    <Page
      title={t('measurementChoiceTitle')}
      right={<AppointmentsButton onPress={() => setShowAppts(true)} count={upcoming.length} />}
      contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32 }}
    >
      <AppointmentsSheet visible={showAppts} onClose={() => setShowAppts(false)} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <Txt style={{ fontSize: 12, color: ink(0.5) }}>Delivery PIN: <Txt style={{ fontWeight: '700', color: C.royalDark }}>{pincode}</Txt></Txt>
        <Pressable onPress={() => setEditingLocation(true)} hitSlop={8}><Txt style={{ fontSize: 12, fontWeight: '700', color: C.goldDark }}>Change</Txt></Pressable>
      </View>
      {/* CASE B: Representative service unavailable here */}
      {!representativeAvailable && (
        <View style={{ marginBottom: 16 }}>
          <RepresentativeUnavailable />
        </View>
      )}
      <Txt style={{ fontSize: 14, color: ink(0.6), marginBottom: 18 }}>{t('measurementChoiceQuestion')}</Txt>
      <View style={{ gap: 12 }}>
        {options.map(({ key, icon: Icon, title, desc, action }) => (
          <Pressable key={key} onPress={action}>
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <IconCircle size={44}>
                <Icon size={18} color={C.goldDark} strokeWidth={1.5} />
              </IconCircle>
              <View style={{ flex: 1 }}>
                <Txt style={{ fontSize: 14, fontWeight: '600' }}>{title}</Txt>
                <Txt style={{ fontSize: 12, color: ink(0.5) }}>{desc}</Txt>
              </View>
              <ChevronRight size={16} color={ink(0.3)} />
            </Card>
          </Pressable>
        ))}
      </View>

      {savedMeasurements.length > 0 && (
        <View style={{ marginTop: 24 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
            <Txt style={{ fontSize: 12, color: ink(0.5) }}>{t('measurementChoiceSaved')}</Txt>
            <Pressable onPress={() => navigate('/saved-measurements')} hitSlop={8}>
              <Txt style={{ fontSize: 12, fontWeight: '600', color: C.goldDark }}>{t('homeViewAll')}</Txt>
            </Pressable>
          </View>
          <Txt style={{ fontSize: 11, color: ink(0.4), marginBottom: 10 }}>Pick a saved measurement for each garment and confirm it to use it for this order.</Txt>

          {/* saved measurements grouped by garment category; a measurement is only used once the customer confirms it */}
          {[...GARMENT_ORDER, undefined].map((g) => {
            const list = savedMeasurements.filter((m) => m.garment === g && isUsable(m));
            if (list.length === 0) return null;
            return (
              <View key={g ?? 'general'} style={{ marginBottom: 14 }}>
                <Txt style={{ fontSize: 10, fontWeight: '600', letterSpacing: 1.6, textTransform: 'uppercase', color: C.goldDark, marginBottom: 6 }}>
                  {g ? garmentInfo[g].title : 'General'}
                </Txt>
                <View style={{ gap: 10 }}>
                  {list.map((m) => {
                    const confirmed = confirmedMeasurements.some((c) => c.id === m.id);
                    return (
                      <Card key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                        {/* While ordering, tapping a measurement opens the confirm sheet (so the order can continue) — not the read-only detail page, which has no way forward. */}
                        <Pressable onPress={() => (selectedDesign ? setToConfirm(m) : navigate(`/measurements/${m.id}`))} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                          <UserCheck size={16} color={C.goldDark} />
                          <View style={{ flex: 1 }}>
                            <Txt style={{ fontSize: 14, fontWeight: '500' }}>{m.name}</Txt>
                            <Txt style={{ fontSize: 11, color: ink(0.4) }}>{t('savedMeasurementsUpdatedOn')} {m.updatedOn} · {sourceLabel(m.source)} · v{m.version ?? 1}</Txt>
                          </View>
                        </Pressable>
                        {confirmed ? (
                          <Pressable onPress={() => { unconfirmMeasurement(m.id); if (selectedDesign?.measurementRef?.profileId === m.id) setItemMeasurement(selectedDesign.id, null); }} hitSlop={6} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, backgroundColor: 'rgba(5,150,105,0.1)', paddingHorizontal: 10, paddingVertical: 6 }}>
                            <Check size={12} color={C.emerald} />
                            <Txt style={{ fontSize: 11, fontWeight: '600', color: C.emerald }}>Confirmed</Txt>
                          </Pressable>
                        ) : (
                          <Pressable onPress={() => setToConfirm(m)} hitSlop={6} style={{ borderRadius: 999, backgroundColor: C.gold, paddingHorizontal: 12, paddingVertical: 6 }}>
                            <Txt style={{ fontSize: 11, fontWeight: '700', color: '#fff' }}>Use</Txt>
                          </Pressable>
                        )}
                      </Card>
                    );
                  })}
                </View>
              </View>
            );
          })}

          {confirmedMeasurements.length > 0 && (
            <Button fullWidth style={{ marginTop: 4 }} onPress={() => navigate(selectedDesign ? '/order-review' : '/designs')}>
              Continue with {confirmedMeasurements.length} confirmed
            </Button>
          )}
        </View>
      )}

      {toConfirm && (
        <MeasurementConfirmSheet
          measurement={toConfirm}
          onClose={() => setToConfirm(null)}
          onConfirm={() => {
            confirmMeasurement(toConfirm.id);
            // criterion 16: the confirmed profile is remembered on THIS cart item, so another garment in the cart never inherits it
            if (selectedDesign) setItemMeasurement(selectedDesign.id, { profileId: toConfirm.id, name: toConfirm.name, version: toConfirm.version ?? 1, source: toConfirm.source, confirmedAt: new Date().toISOString() });
            setMeasurementOption('saved');
            setToConfirm(null);
          }}
        />
      )}
    </Page>
  );
}