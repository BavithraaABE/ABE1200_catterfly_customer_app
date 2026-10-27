import React, { useState } from 'react';
import { Check, ChevronLeft, Pencil, Trash2, X } from 'lucide-react-native';
import { TextInput, View } from 'react-native';
import { Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { ScrollView } from 'react-native';
import { useMeasurement } from '../contexts/MeasurementContext';
import { fieldsByGarment, garmentInfo, legacyFields, type GarmentFieldDef } from '../data/measurementFields';
import type { GarmentType } from '../types';
import { useNavigate, useParams } from '../nav/router';
import { C, fontFor, gld, ink, roy } from '../theme';
import { Badge, Button, Card, Txt } from '../ui';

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
  const { getMeasurement, updateMeasurement, removeMeasurement } = useMeasurement();
  const measurement = id ? getMeasurement(id) : undefined;
  const [isEditing, setIsEditing] = useState(false);
  const [draftName, setDraftName] = useState(measurement?.name ?? '');
  const [draftValues, setDraftValues] = useState<Record<string, number>>(withAllFields(measurement?.values, measurement?.garment));

  if (!measurement) {
    return (
      <View style={{ flex: 1, backgroundColor: C.ivory, paddingTop: insets.top }}>
        <StatusBar style="dark" />
        <Txt style={{ paddingHorizontal: 20, paddingTop: 40, textAlign: 'center', color: ink(0.4), fontSize: 14 }}>This measurement no longer exists.</Txt>
      </View>
    );
  }

  const fields = fieldsFor(measurement.garment);
  const startEditing = () => {
    setDraftName(measurement.name);
    setDraftValues(withAllFields(measurement.values, measurement.garment));
    setIsEditing(true);
  };
  const saveEditing = () => {
    if (!id) return;
    updateMeasurement(id, draftValues, draftName, measurement.garment);
    setIsEditing(false);
    navigate('/profile');
  };
  const handleDelete = () => {
    if (!id) return;
    removeMeasurement(id);
    navigate('/profile');
  };
  const displayValues = isEditing ? draftValues : withAllFields(measurement.values, measurement.garment);

  return (
    <View style={{ flex: 1, backgroundColor: C.ivory, paddingTop: insets.top }}>
      <StatusBar style="dark" />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 }}>
        <Pressable onPress={() => navigate('/profile')} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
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
          <View style={{ marginBottom: 12 }}>
            <Badge tone="gold">{garmentInfo[measurement.garment].title}</Badge>
          </View>
        )}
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
    </View>
  );
}
