// LOCATION: src/pages/Addresses.tsx (REPLACE EXISTING FILE)
// Adds edit + Home/Work/Other labels while retaining serviceability validation and shared address context.
import React, { useState } from 'react';
import { MapPin, Plus, Trash2, Pencil } from 'lucide-react-native';
import { Pressable, View, Alert } from 'react-native';
import { Page } from '../components/layout';
import { AddressForm, useAddressForm } from '../components/AddressForm';
import { useUser } from '../contexts/UserContext';
import { useLanguage } from '../contexts/LanguageContext';
import { C, ink, gld } from '../theme';
import { Badge, Button, Card, Txt } from '../ui';
import type { Address } from '../types';

const LABELS = ['Home', 'Work', 'Other'] as const;
type AddressLabel = typeof LABELS[number];

export default function Addresses() {
  const { addresses, addAddress, updateAddress, removeAddress, setDefaultAddress } = useUser();
  const { t } = useLanguage();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [label, setLabel] = useState<AddressLabel>('Home');
  const form = useAddressForm();

  const beginAdd = () => { setEditingId(null); setLabel('Home'); form.reset(); setShowForm(true); };
  const beginEdit = (a: Address) => {
    setEditingId(a.id);
    setLabel((LABELS as readonly string[]).includes(a.label) ? a.label as AddressLabel : 'Other');
    form.reset();
    const values = { doorNo: a.doorNo ?? '', building: a.building ?? '', street: a.street ?? '', area: a.area ?? '', city: a.city ?? '', state: a.state ?? '', pincode: a.pincode ?? '', landmark: a.landmark ?? '', instructions: a.instructions ?? '' };
    Object.entries(values).forEach(([key, value]) => form.setField(key as keyof typeof values, value));
    setShowForm(true);
  };
  const save = () => {
    form.markTouched();
    if (!form.canSubmit) return;
    const f = form.fields;
    const record: Address = {
      id: editingId ?? `a${Date.now()}`, label, line1: form.fullAddress,
      city: f.city.trim(), pincode: f.pincode, doorNo: f.doorNo.trim(), building: f.building.trim(),
      street: f.street.trim(), area: f.area.trim(), state: f.state.trim(), landmark: f.landmark.trim(),
      instructions: f.instructions.trim() || undefined,
    };
    if (editingId) updateAddress(record); else addAddress(record);
    setShowForm(false); setEditingId(null); form.reset();
  };
  const confirmDelete = (id: string) => Alert.alert('Delete address?', 'This address will be removed from your saved addresses.', [
    { text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => removeAddress(id) },
  ]);

  return (
    <Page title={t('myAddresses')} contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32 }}>
      <Txt style={{ fontSize: 12, color: ink(0.5), marginBottom: 14 }}>Your saved addresses can be selected during order placement and representative bookings.</Txt>
      <View style={{ gap: 12 }}>
        {addresses.map((a) => (
          <Card key={a.id} style={{ flexDirection: 'row', gap: 12, padding: 14 }}>
            <MapPin size={17} color={C.goldDark} style={{ marginTop: 2 }} />
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}><Txt style={{ fontSize: 14, fontWeight: '600' }}>{a.label}</Txt>{a.isDefault && <Badge tone="gold">{t('addressesDefault')}</Badge>}</View>
              <Txt style={{ fontSize: 12, color: ink(0.55), marginTop: 4 }}>{a.line1}{a.doorNo ? '' : `, ${a.city} - ${a.pincode}`}</Txt>
              {!!a.instructions && <Txt style={{ fontSize: 11, color: ink(0.45), marginTop: 3 }}>Note: {a.instructions}</Txt>}
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 15, marginTop: 11, alignItems: 'center' }}>
                {!a.isDefault && <Pressable onPress={() => setDefaultAddress(a.id)}><Txt style={{ fontSize: 11, fontWeight: '700', color: C.goldDark }}>{t('addressesSetDefault')}</Txt></Pressable>}
                <Pressable onPress={() => beginEdit(a)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Pencil size={12} color={C.royal} /><Txt style={{ fontSize: 11, fontWeight: '600', color: C.royal }}>Edit</Txt></Pressable>
                <Pressable onPress={() => confirmDelete(a.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Trash2 size={12} color={C.blush} /><Txt style={{ fontSize: 11, fontWeight: '600', color: C.blush }}>{t('addressesRemove')}</Txt></Pressable>
              </View>
            </View>
          </Card>
        ))}
        {!addresses.length && <Card style={{ padding: 22, alignItems: 'center' }}><MapPin size={24} color={C.goldDark} /><Txt style={{ marginTop: 8, color: ink(0.55), fontSize: 13 }}>No saved addresses yet.</Txt></Card>}
      </View>
      {showForm ? (
        <Card style={{ marginTop: 16, padding: 14, gap: 12 }}>
          <Txt display style={{ fontSize: 18, fontWeight: '600' }}>{editingId ? 'Edit address' : t('addressesAddNew')}</Txt>
          <Txt style={{ fontSize: 11, color: ink(0.5) }}>Address label</Txt>
          <View style={{ flexDirection: 'row', gap: 8 }}>{LABELS.map((item) => <Pressable key={item} onPress={() => setLabel(item)} style={{ flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: label === item ? C.goldDark : gld(0.25), backgroundColor: label === item ? gld(0.13) : '#fff' }}><Txt style={{ fontSize: 12, fontWeight: '600', color: label === item ? C.goldDark : ink(0.6) }}>{item}</Txt></Pressable>)}</View>
          <AddressForm form={form} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}><Button variant="outline" fullWidth onPress={() => { form.reset(); setShowForm(false); setEditingId(null); }}>{t('addressesCancel')}</Button></View>
            <View style={{ flex: 1 }}><Button fullWidth disabled={!form.canSubmit} onPress={save}>{t('addressesSave')}</Button></View>
          </View>
        </Card>
      ) : <Button variant="outline" fullWidth style={{ marginTop: 16 }} onPress={beginAdd}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Plus size={15} color={C.royal} /><Txt style={{ color: C.royal, fontSize: 14, fontWeight: '500' }}>{t('addressesAddNew')}</Txt></View></Button>}
    </Page>
  );
}
