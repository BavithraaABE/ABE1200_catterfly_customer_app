// LOCATION: src/pages/MeasurementDetail.tsx   (REPLACE the existing file)
// CHANGE: shows the source (incl. Video-call assisted) and an always-visible STATUS badge; each version-history entry shows source + status.
import React, { useState } from 'react';
import { Check, ChevronLeft, Pencil, Trash2, X, History } from 'lucide-react-native';
import { TextInput, View } from 'react-native';
import { Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { ScrollView } from 'react-native';
import { useMeasurement } from '../contexts/MeasurementContext';
import { GuideImageModal } from '../components/measurement';
import { fieldsByGarment, garmentInfo, legacyFields, type GarmentFieldDef } from '../data/measurementFields';
import type { GarmentType } from '../types';
import { useNavigate, useParams } from '../nav/router';
import { C, fontFor, gld, ink, roy } from '../theme';
import { Badge, Button, Card, Txt } from '../ui';
import { isAssistedSource, sourceLabel, sourceTone, statusLabel } from '../lib/measurementSource';

function fieldsFor(garment?: GarmentType): GarmentFieldDef[] {
  return garment ? fieldsByGarment[garment] : legacyFields;
}
function withAllFields(values: Record<string, number> | undefined, garment?: GarmentType): Record<string, number> {
  const merged: Record<string, number> = {};
  fieldsFor(garment).forEach(({ key }) => {
    merged[key] = values?.[key] ?? 0;
  });
  return merged;
}

export default function MeasurementDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const insets = useSafeAreaInsets();
  const { getMeasurement, updateMeasurement, removeMeasurement, approveRepresentativeMeasurement, rejectRepresentativeMeasurement } = useMeasurement();
  const measurement = id ? getMeasurement(id) : undefined;
  const [isEditing, setIsEditing] = useState(false);
  const [draftName, setDraftName] = useState(measurement?.name ?? '');
  const [draftValues, setDraftValues] = useState<Record<string, number>>(withAllFields(measurement?.values, measurement?.garment));
  const [showGuide, setShowGuide] = useState(false);

  if (!measurement) {
    return (
      <View style={{ flex: 1, backgroundColor: C.ivory, paddingTop: insets.top }}>
        <StatusBar style="dark" />
        <Txt style={{ paddingHorizontal: 20, paddingTop: 40, textAlign: 'center', color: ink(0.4), fontSize: 14 }}>This measurement no longer exists.</Txt>
      </View>
    );
  }

  const fields = fieldsFor(measurement.garment);
  const formatDate = (value?: string) => value && !Number.isNaN(new Date(value).getTime()) ? new Date(value).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Not available';
  const startEditing = () => {
    setDraftName(measurement.name);
    setDraftValues(withAllFields(measurement.values, measurement.garment));
    setIsEditing(true);
  };
  const saveEditing = () => {
    if (!id) return;
    updateMeasurement(id, draftValues, draftName, measurement.garment);
    setIsEditing(false);
    navigate(-1);
  };
  const handleDelete = () => {
    if (!id) return;
    removeMeasurement(id);
    navigate(-1);
  };
  const displayValues = isEditing ? draftValues : withAllFields(measurement.values, measurement.garment);

  return (
    <View style={{ flex: 1, backgroundColor: C.ivory, paddingTop: insets.top }}>
      <StatusBar style="dark" />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 }}>
        <Pressable onPress={() => navigate(-1)} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
          <ChevronLeft size={18} color={C.royalDark} />
        </Pressable>
        {isEditing ? (
          <TextInput
            value={draftName}
            onChangeText={setDraftName}
            style={{ flex: 1, fontFamily: fontFor(600, true), fontSize: 18, color: C.royalDark, borderBottomWidth: 1, borderBottomColor: gld(0.4), paddingVertical: 2 }}
          />
        ) : (
          <Txt display style={{ flex: 1, fontSize: 18, fontWeight: '600' }}>{measurement.name}</Txt>
        )}
        {!isEditing && (
          <Pressable onPress={startEditing} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: gld(0.15), alignItems: 'center', justifyContent: 'center' }}>
            <Pencil size={15} color={C.goldDark} />
          </Pressable>
        )}
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}>
        <Txt style={{ fontSize: 11, color: ink(0.4), marginBottom: 6 }}>{isEditing ? 'Edit measurements below' : `Updated on ${measurement.updatedOn}`}</Txt>
        {measurement.garment && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, flexWrap: 'wrap', marginBottom: 12 }}>
            <Badge tone="gold">{garmentInfo[measurement.garment].title}</Badge>
            <Badge tone={sourceTone(measurement.source)}>{sourceLabel(measurement.source)}</Badge>
            {!!measurement.representativeName && <Txt style={{ fontSize: 11, color: ink(0.45) }}>by {measurement.representativeName}</Txt>}
            <Badge tone={measurement.approvalStatus === 'pending_review' ? 'gold' : 'royal'}>{statusLabel(measurement)}</Badge>
          </View>
        )}
        <Card style={{ padding: 13, marginBottom: 14, gap: 7 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Txt style={{ fontSize: 11, color: ink(0.5) }}>Measurement date</Txt><Txt style={{ fontSize: 11, fontWeight: '600' }}>{formatDate(measurement.measurementDate ?? measurement.submittedAt)}</Txt></View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Txt style={{ fontSize: 11, color: ink(0.5) }}>Last updated</Txt><Txt style={{ fontSize: 11, fontWeight: '600' }}>{formatDate(measurement.submittedAt)}</Txt></View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Txt style={{ fontSize: 11, color: ink(0.5) }}>Version</Txt><Txt style={{ fontSize: 11, fontWeight: '600' }}>v{measurement.version ?? 1}</Txt></View>
          {!!measurement.representativeId && <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Txt style={{ fontSize: 11, color: ink(0.5) }}>Representative ID</Txt><Txt style={{ fontSize: 11, fontWeight: '600' }}>{measurement.representativeId}</Txt></View>}
        </Card>
        {isAssistedSource(measurement.source) && measurement.approvalStatus === 'pending_review' && !isEditing && (
          <Card style={{ padding: 14, marginBottom: 14, gap: 9 }}>
            <Txt style={{ fontSize: 13, fontWeight: '700' }}>Review representative submission</Txt>
            <Txt style={{ fontSize: 11, color: ink(0.55), lineHeight: 17 }}>Check the measurements above. Approving makes this the latest approved set. If you keep your previous measurements, this submission will not replace them.</Txt>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}><Button fullWidth onPress={() => { approveRepresentativeMeasurement(measurement.id); navigate(-1); }}>Approve measurements</Button></View>
              <View style={{ flex: 1 }}><Button variant="outline" fullWidth onPress={() => { rejectRepresentativeMeasurement(measurement.id); navigate(-1); }}>Keep previous</Button></View>
            </View>
          </Card>
        )}
        {measurement.garment && <Button variant="outline" fullWidth style={{ marginBottom: 14 }} onPress={() => setShowGuide(true)}>View {garmentInfo[measurement.garment].title} measurement guide</Button>}
        <Card style={{ padding: 0 }}>
          {fields.map(({ key, shortLabel, unit }, i) => {
            const value = displayValues[key];
            return (
              <View
                key={key}
                style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, paddingHorizontal: 16, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: roy(0.05) }}
              >
                <Txt style={{ fontSize: 14, color: ink(0.7) }}>{shortLabel}</Txt>
                {isEditing ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <TextInput
                      keyboardType="numeric"
                      value={String(value)}
                      onChangeText={(v) => setDraftValues((prev) => ({ ...prev, [key]: Number(v) || 0 }))}
                      style={{ width: 64, textAlign: 'right', fontSize: 14, fontWeight: '600', color: C.royalDark, backgroundColor: 'rgba(253,246,236,0.6)', borderRadius: 8, borderWidth: 1, borderColor: roy(0.1), paddingHorizontal: 8, paddingVertical: 4 }}
                    />
                    <Txt style={{ fontSize: 11, color: ink(0.4) }}>{unit}</Txt>
                  </View>
                ) : (
                  <Txt style={{ fontSize: 14, fontWeight: '600' }}>
                    {value > 0 ? value : '—'} <Txt style={{ color: ink(0.4), fontWeight: '400' }}>{unit}</Txt>
                  </Txt>
                )}
              </View>
            );
          })}
        </Card>

        {!!measurement.history?.length && (
          <View style={{ marginTop: 18, gap: 9 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}><History size={15} color={C.goldDark} /><Txt style={{ fontSize: 13, fontWeight: '700' }}>Measurement version history</Txt></View>
            {measurement.history.map((entry) => (
              <Card key={`${measurement.id}-v${entry.version}`} style={{ padding: 12, gap: 6 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Txt style={{ fontSize: 12, fontWeight: '700' }}>Version {entry.version}</Txt>
                  <Badge tone={sourceTone(entry.source)}>{sourceLabel(entry.source)}</Badge>
                </View>
                <Txt style={{ fontSize: 10.5, color: ink(0.48) }}>Recorded: {formatDate(entry.measurementDate)} · Updated: {formatDate(entry.lastUpdatedAt)} · {statusLabel(entry)}</Txt>
                {!!entry.representativeId && <Txt style={{ fontSize: 10.5, color: ink(0.48) }}>Representative ID: {entry.representativeId}</Txt>}
                {fields.map(({ key, shortLabel, unit }) => <View key={`${entry.version}-${key}`} style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Txt style={{ fontSize: 11, color: ink(0.55) }}>{shortLabel}</Txt><Txt style={{ fontSize: 11, fontWeight: '600' }}>{entry.values[key] > 0 ? `${entry.values[key]} ${unit}` : '—'}</Txt></View>)}
              </Card>
            ))}
          </View>
        )}

        {isEditing ? (
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 24 }}>
            <View style={{ flex: 1 }}>
              <Button variant="outline" fullWidth onPress={() => setIsEditing(false)}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <X size={15} color={C.royal} />
                  <Txt style={{ color: C.royal, fontSize: 14, fontWeight: '500' }}>Cancel</Txt>
                </View>
              </Button>
            </View>
            <View style={{ flex: 1 }}>
              <Button fullWidth onPress={saveEditing}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Check size={15} color={C.royalDark} />
                  <Txt style={{ fontSize: 15, fontWeight: '600' }}>Save</Txt>
                </View>
              </Button>
            </View>
          </View>
        ) : (
          <Button variant="outline" fullWidth style={{ marginTop: 24 }} color={C.blush} borderColor={`${C.blush}4d`} onPress={handleDelete}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Trash2 size={15} color={C.blush} />
              <Txt style={{ color: C.blush, fontSize: 14, fontWeight: '500' }}>Delete Measurement</Txt>
            </View>
          </Button>
        )}
      </ScrollView>
      {showGuide && measurement.garment && <GuideImageModal garment={measurement.garment} onClose={() => setShowGuide(false)} />}
    </View>
  );
}