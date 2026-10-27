// LOCATION: src/pages/SavedMeasurements.tsx   (REPLACE the existing file)
import React, { useState } from 'react';
import { Plus, Ruler, Trash2, X } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { Page } from '../components/layout';
import { AppointmentsButton, AppointmentsSheet, useAppointmentGroups } from '../components/AppointmentsSheet';
import { useMeasurement } from '../contexts/MeasurementContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useNavigate } from '../nav/router';
import { C, ink } from '../theme';
import { Button, Card, Field, IconCircle, Sheet, Txt } from '../ui';

export default function SavedMeasurements() {
  const navigate = useNavigate();
  const { savedMeasurements, removeMeasurement } = useMeasurement();
  const { t } = useLanguage();
  const [showNamePrompt, setShowNamePrompt] = useState(false);
  const [profileName, setProfileName] = useState('');
  const [showAppts, setShowAppts] = useState(false);
  const { upcoming } = useAppointmentGroups();

  const handleContinue = () => {
    const trimmed = profileName.trim();
    if (!trimmed) return;
    setShowNamePrompt(false);
    navigate('/self-measurement', { state: { profileName: trimmed } });
  };

  return (
    <Page
      title={t('myMeasurements')}
      right={<AppointmentsButton onPress={() => setShowAppts(true)} count={upcoming.length} />}
      contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32 }}
    >
      <AppointmentsSheet visible={showAppts} onClose={() => setShowAppts(false)} />
      <View style={{ gap: 10 }}>
        {savedMeasurements.map((m) => (
          <Pressable key={m.id} onPress={() => navigate(`/measurements/${m.id}`)}>
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <IconCircle>
                <Ruler size={16} color={C.goldDark} />
              </IconCircle>
              <View style={{ flex: 1 }}>
                <Txt style={{ fontSize: 14, fontWeight: '600' }}>{m.name}</Txt>
                <Txt style={{ fontSize: 11, color: ink(0.4) }}>{t('savedMeasurementsUpdatedOn')} {m.updatedOn}</Txt>
              </View>
              <Pressable onPress={() => removeMeasurement(m.id)} hitSlop={8}>
                <Trash2 size={15} color={`${C.blush}b3`} />
              </Pressable>
            </Card>
          </Pressable>
        ))}
        {savedMeasurements.length === 0 && <Txt style={{ textAlign: 'center', color: ink(0.4), fontSize: 14, paddingVertical: 40 }}>{t('savedMeasurementsEmpty')}</Txt>}
      </View>

      <Button
        variant="outline"
        fullWidth
        style={{ marginTop: 24 }}
        onPress={() => {
          setProfileName('');
          setShowNamePrompt(true);
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Plus size={15} color={C.royal} />
          <Txt style={{ color: C.royal, fontSize: 14, fontWeight: '500' }}>{t('savedMeasurementsAddNew')}</Txt>
        </View>
      </Button>

      {showNamePrompt && (
        <Sheet visible onClose={() => setShowNamePrompt(false)}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
            <Txt display style={{ fontSize: 16, fontWeight: '600', flex: 1 }}>Whose measurements are these?</Txt>
            <Pressable onPress={() => setShowNamePrompt(false)} style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(59,10,69,0.05)', alignItems: 'center', justifyContent: 'center' }}>
              <X size={14} color={ink(0.5)} />
            </Pressable>
          </View>
          <Txt style={{ fontSize: 12, color: ink(0.45), marginBottom: 16 }}>This name will be shown on the saved measurement, e.g. "Bhavitra's measurement".</Txt>
          <Field autoFocus value={profileName} onChangeText={setProfileName} onSubmitEditing={handleContinue} placeholder="Enter name (e.g. Bhavitra)" />
          <Button fullWidth style={{ marginTop: 16 }} disabled={!profileName.trim()} onPress={handleContinue}>Continue</Button>
        </Sheet>
      )}
    </Page>
  );
}