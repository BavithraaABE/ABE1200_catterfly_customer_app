// LOCATION: src/pages/SavedMeasurements.tsx   (REPLACE the existing file)
// CHANGE: every profile card now shows source (self / Representative / video call), latest update date, STATUS (approved / awaiting review)
//         and VERSION with a link to its history. Video-call measurements are reviewed the same way as Representative ones.
// Centralised customer measurement profiles: latest values, source, timestamp, guide and profile history.
import React, { useState } from 'react';
import { Plus, Ruler, Trash2, X, BookOpen, ChevronRight } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { Page } from '../components/layout';
import { AppointmentsButton, AppointmentsSheet, useAppointmentGroups } from '../components/AppointmentsSheet';
import { GuideImageModal } from '../components/measurement';
import { useMeasurement } from '../contexts/MeasurementContext';
import { formatUpdated, isAssistedSource, sourceLabel, sourceTone, statusLabel } from '../lib/measurementSource';
import { useLanguage } from '../contexts/LanguageContext';
import { GARMENT_ORDER, garmentInfo, fieldsByGarment } from '../data/measurementFields';
import type { GarmentType, Measurement } from '../types';
import { useNavigate } from '../nav/router';
import { C, gld, ink } from '../theme';
import { Badge, Button, Card, Field, Sheet, Txt } from '../ui';

const updatedLabel = formatUpdated;

export default function SavedMeasurements() {
  const navigate = useNavigate();
  const { savedMeasurements, removeMeasurement, getMeasurementsByGarment } = useMeasurement();
  const { t } = useLanguage();
  const [showNamePrompt, setShowNamePrompt] = useState(false);
  const [pendingGarment, setPendingGarment] = useState<GarmentType | undefined>(undefined);
  const [profileName, setProfileName] = useState('');
  const [showAppts, setShowAppts] = useState(false);
  const [guideGarment, setGuideGarment] = useState<GarmentType | null>(null);
  const { upcoming } = useAppointmentGroups();

  const openAdd = (garment?: GarmentType) => { setPendingGarment(garment); setProfileName(''); setShowNamePrompt(true); };
  const handleContinue = () => {
    const trimmed = profileName.trim();
    if (!trimmed) return;
    setShowNamePrompt(false);
    navigate('/self-measurement', { state: { profileName: trimmed, garment: pendingGarment } });
  };

  const general = savedMeasurements.filter((m) => !m.garment);
  const row = (m: Measurement) => (
    <Pressable key={m.id} onPress={() => navigate(`/measurements/${m.id}`)}>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: gld(0.14), alignItems: 'center', justifyContent: 'center' }}><Ruler size={16} color={C.goldDark} /></View>
        <View style={{ flex: 1 }}>
          <Txt style={{ fontSize: 14, fontWeight: '600' }}>{m.name}</Txt>
          <Txt style={{ fontSize: 11, color: ink(0.45), marginTop: 2 }}>Last updated: {updatedLabel(m)}</Txt>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 5, flexWrap: 'wrap' }}>
            <Badge tone={sourceTone(m.source)}>{sourceLabel(m.source)}</Badge>
            <Badge tone="royal">{statusLabel(m)}</Badge>
            <Txt style={{ fontSize: 10, color: ink(0.45) }}>v{m.version ?? 1}</Txt>
            {!!m.representativeName && <Txt style={{ fontSize: 10, color: ink(0.45) }}>by {m.representativeName}</Txt>}
          </View>
        </View>
        <Pressable onPress={() => removeMeasurement(m.id)} hitSlop={8}><Trash2 size={15} color={`${C.blush}b3`} /></Pressable>
      </Card>
    </Pressable>
  );

  return (
    <Page title="Garment Measurements" right={<AppointmentsButton onPress={() => setShowAppts(true)} count={upcoming.length} />} contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32 }}>
      <AppointmentsSheet visible={showAppts} onClose={() => setShowAppts(false)} />
      <Txt style={{ fontSize: 12, color: ink(0.5), lineHeight: 18, marginBottom: 18 }}>All approved self-measured and Representative-measured profiles are organised here by garment. The latest saved values are shown first.</Txt>

      {GARMENT_ORDER.map((g) => {
        const list = getMeasurementsByGarment(g);
        const pendingReview = list.filter((m) => isAssistedSource(m.source) && m.approvalStatus === 'pending_review');
        const approvedList = list.filter((m) => m.approvalStatus !== 'pending_review' && m.approvalStatus !== 'rejected');
        const latest = approvedList[0];
        const fields = fieldsByGarment[g];
        return (
          <View key={g} style={{ marginBottom: 22 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 9 }}>
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Txt style={{ fontSize: 12, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase', color: C.goldDark }}>{garmentInfo[g].title}</Txt>
                <Txt style={{ fontSize: 11, color: ink(0.42), marginTop: 2 }}>{approvedList.length ? `${approvedList.length} approved profile${approvedList.length === 1 ? '' : 's'}` : 'No approved measurements yet'}</Txt>
              </View>
              <Pressable onPress={() => openAdd(g)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, borderWidth: 1, borderColor: gld(0.5), paddingHorizontal: 12, paddingVertical: 7 }}><Plus size={12} color={C.goldDark} /><Txt style={{ fontSize: 12, fontWeight: '600', color: C.goldDark }}>Add</Txt></Pressable>
            </View>

            {pendingReview.map((pending) => (
              <Card key={pending.id} style={{ padding: 13, marginBottom: 8, borderWidth: 1, borderColor: gld(0.55), gap: 8 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <Txt style={{ fontSize: 13, fontWeight: '700', flex: 1 }}>{pending.source === 'video_call' ? 'New video-call submission' : 'New Representative submission'}</Txt>
                  <Badge tone="gold">Review required</Badge>
                </View>
                <Txt style={{ fontSize: 11, color: ink(0.52) }}>Submitted {updatedLabel(pending)}{pending.representativeId ? ` · Rep ID ${pending.representativeId}` : ''}</Txt>
                <Button fullWidth onPress={() => navigate(`/measurements/${pending.id}`)}>Review measurements</Button>
              </Card>
            ))}

            {latest ? (
              <Card style={{ padding: 14, gap: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <View style={{ flex: 1 }}><Txt style={{ fontSize: 14, fontWeight: '700' }}>{latest.name}</Txt><Txt style={{ fontSize: 10.5, color: ink(0.45), marginTop: 3 }}>Last updated: {updatedLabel(latest)}</Txt></View>
                  <Badge tone={sourceTone(latest.source)}>{sourceLabel(latest.source)}</Badge>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <Badge tone="royal">{statusLabel(latest)}</Badge>
                  <Txt style={{ fontSize: 11, fontWeight: '600', color: ink(0.6) }}>Version {latest.version ?? 1}</Txt>
                  {!!latest.history?.length && (
                    <Pressable onPress={() => navigate(`/measurements/${latest.id}`)} hitSlop={6}>
                      <Txt style={{ fontSize: 11, fontWeight: '700', color: C.goldDark }}>History ({latest.history.length})</Txt>
                    </Pressable>
                  )}
                </View>
                {fields.map((field, index) => (
                  <View key={field.key} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderTopWidth: index === 0 ? 1 : 0, borderColor: 'rgba(59,10,69,0.07)' }}>
                    <Txt style={{ fontSize: 12, color: ink(0.58), flex: 1 }}>{field.shortLabel}</Txt>
                    <Txt style={{ fontSize: 12, fontWeight: '600', color: C.royalDark }}>{latest.values[field.key] > 0 ? latest.values[field.key] : '—'} {field.unit}</Txt>
                  </View>
                ))}
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                  <View style={{ flex: 1 }}><Button variant="outline" fullWidth onPress={() => setGuideGarment(g)}><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}><BookOpen size={14} color={C.royal} /><Txt style={{ fontSize: 12, color: C.royal }}>Measurement Guide</Txt></View></Button></View>
                  <View style={{ flex: 1 }}><Button fullWidth onPress={() => navigate(`/measurements/${latest.id}`)}><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}><Txt style={{ fontSize: 12 }}>View / Edit</Txt><ChevronRight size={14} color={C.royalDark} /></View></Button></View>
                </View>
                {!!latest.representativeName && <Txt style={{ fontSize: 10.5, color: ink(0.45) }}>Recorded by {latest.representativeName}</Txt>}
              </Card>
            ) : (
              <Card style={{ padding: 14 }}><Txt style={{ fontSize: 12, color: ink(0.45) }}>Add a {garmentInfo[g].title.toLowerCase()} profile to see its latest saved values here.</Txt><Pressable onPress={() => setGuideGarment(g)} style={{ marginTop: 8 }}><Txt style={{ fontSize: 12, fontWeight: '600', color: C.goldDark }}>View measurement guide</Txt></Pressable></Card>
            )}

            {approvedList.length > 1 && <View style={{ gap: 8, marginTop: 9 }}><Txt style={{ fontSize: 11, fontWeight: '600', color: ink(0.5) }}>Other approved profiles</Txt>{approvedList.slice(1).map(row)}</View>}
          </View>
        );
      })}

      {general.length > 0 && <View style={{ marginBottom: 20 }}><Txt style={{ fontSize: 11, fontWeight: '600', color: ink(0.5), marginBottom: 8 }}>Earlier general measurements</Txt><View style={{ gap: 8 }}>{general.map(row)}</View></View>}
      <Button variant="outline" fullWidth onPress={() => openAdd(undefined)}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Plus size={15} color={C.royal} /><Txt style={{ color: C.royal, fontSize: 14, fontWeight: '500' }}>{t('savedMeasurementsAddNew')}</Txt></View></Button>

      {guideGarment && <GuideImageModal garment={guideGarment} onClose={() => setGuideGarment(null)} />}
      {showNamePrompt && <Sheet visible onClose={() => setShowNamePrompt(false)}><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}><Txt display style={{ fontSize: 16, fontWeight: '600', flex: 1 }}>{pendingGarment ? `${garmentInfo[pendingGarment].title} — whose measurements?` : 'Whose measurements are these?'}</Txt><Pressable onPress={() => setShowNamePrompt(false)}><X size={14} color={ink(0.5)} /></Pressable></View><Txt style={{ fontSize: 12, color: ink(0.45), marginBottom: 16 }}>Name this profile so it is easy to identify when placing an order.</Txt><Field autoFocus value={profileName} onChangeText={setProfileName} onSubmitEditing={handleContinue} placeholder="Enter profile name" /><Button fullWidth style={{ marginTop: 16 }} disabled={!profileName.trim()} onPress={handleContinue}>Continue</Button></Sheet>}
    </Page>
  );
}