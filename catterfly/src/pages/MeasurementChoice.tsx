// LOCATION: src/pages/MeasurementChoice.tsx   (REPLACE the existing file)
import React, { useState } from 'react';
import { CalendarClock, ChevronRight, ClipboardList, UserCheck, Video } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { Page } from '../components/layout';
import { AppointmentsButton, AppointmentsSheet, useAppointmentGroups } from '../components/AppointmentsSheet';
import { useMeasurement } from '../contexts/MeasurementContext';
import { useCart } from '../contexts/CartContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useNavigate } from '../nav/router';
import { C, ink } from '../theme';
import { Card, IconCircle, Txt } from '../ui';

export default function MeasurementChoice() {
  const navigate = useNavigate();
  const { savedMeasurements } = useMeasurement();
  const { setMeasurementOption } = useCart();
  const { t } = useLanguage();
  const [showAppts, setShowAppts] = useState(false);
  const { upcoming } = useAppointmentGroups();

  const options = [
    {
      icon: UserCheck,
      titleKey: 'optionMeasureHome' as const,
      descKey: 'optionMeasureHomeDesc' as const,
      action: () => {
        setMeasurementOption('self');
        navigate('/self-measurement');
      },
    },
    {
      icon: ClipboardList,
      titleKey: 'optionUploadMeasurements' as const,
      descKey: 'optionUploadMeasurementsDesc' as const,
      action: () => {
        setMeasurementOption('self');
        navigate('/upload-measurement');
      },
    },
    {
      icon: CalendarClock,
      titleKey: 'optionBookMeasurement' as const,
      descKey: 'optionBookMeasurementDesc' as const,
      action: () => {
        setMeasurementOption('book');
        navigate('/book-measurement');
      },
    },
    {
      icon: Video,
      titleKey: 'optionVideoCallAssist' as const,
      descKey: 'optionVideoCallAssistDesc' as const,
      action: () => {
        setMeasurementOption('self');
        navigate('/video-call-measurement');
      },
    },
  ];

  return (
    <Page
      title={t('measurementChoiceTitle')}
      right={<AppointmentsButton onPress={() => setShowAppts(true)} count={upcoming.length} />}
      contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32 }}
    >
      <AppointmentsSheet visible={showAppts} onClose={() => setShowAppts(false)} />
      <Txt style={{ fontSize: 14, color: ink(0.6), marginBottom: 18 }}>{t('measurementChoiceQuestion')}</Txt>
      <View style={{ gap: 12 }}>
        {options.map(({ icon: Icon, titleKey, descKey, action }) => (
          <Pressable key={titleKey} onPress={action}>
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <IconCircle size={44}>
                <Icon size={18} color={C.goldDark} strokeWidth={1.5} />
              </IconCircle>
              <View style={{ flex: 1 }}>
                <Txt style={{ fontSize: 14, fontWeight: '600' }}>{t(titleKey)}</Txt>
                <Txt style={{ fontSize: 12, color: ink(0.5) }}>{t(descKey)}</Txt>
              </View>
              <ChevronRight size={16} color={ink(0.3)} />
            </Card>
          </Pressable>
        ))}
      </View>

      {savedMeasurements.length > 0 && (
        <View style={{ marginTop: 24 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <Txt style={{ fontSize: 12, color: ink(0.5) }}>{t('measurementChoiceSaved')}</Txt>
            <Pressable onPress={() => navigate('/measurements')} hitSlop={8}>
              <Txt style={{ fontSize: 12, fontWeight: '600', color: C.goldDark }}>{t('homeViewAll')}</Txt>
            </Pressable>
          </View>
          {/* every saved measurement; tapping one opens its details (not the order review) */}
          <View style={{ gap: 10 }}>
            {savedMeasurements.map((m) => (
              <Pressable key={m.id} onPress={() => navigate(`/measurements/${m.id}`)}>
                <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <UserCheck size={16} color={C.goldDark} />
                  <View style={{ flex: 1 }}>
                    <Txt style={{ fontSize: 14, fontWeight: '500' }}>{m.name}</Txt>
                    <Txt style={{ fontSize: 11, color: ink(0.4) }}>{t('savedMeasurementsUpdatedOn')} {m.updatedOn}</Txt>
                  </View>
                  <ChevronRight size={16} color={ink(0.3)} />
                </Card>
              </Pressable>
            ))}
          </View>
        </View>
      )}
    </Page>
  );
}