import React, { useState } from 'react';
import { MapPin, Plus, Trash2 } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
// LOCATION: src/pages/Addresses.tsx   (REPLACE the existing file)
import { Page } from '../components/layout';
import { AddressForm, useAddressForm } from '../components/AddressForm'; // NEW (structured address + serviceability)
import { useUser } from '../contexts/UserContext';
import { useLanguage } from '../contexts/LanguageContext';
import { C, ink } from '../theme';
import { Badge, Button, Card, Field, Txt } from '../ui';

export default function Addresses() {
  const { addresses, addAddress, removeAddress, setDefaultAddress } = useUser();
  const { t } = useLanguage();
  const [showForm, setShowForm] = useState(false);
  const [label, setLabel] = useState('');
  const form = useAddressForm();

  const save = () => {
    form.markTouched();
    if (!label.trim() || !form.canSubmit) return; // all mandatory fields + serviceability check passed
    const f = form.fields;
    addAddress({
      id: `a${Date.now()}`,
      label: label.trim(),
      line1: form.fullAddress,
      city: f.city.trim(),
      pincode: f.pincode,
      doorNo: f.doorNo.trim(),
      building: f.building.trim(),
      street: f.street.trim(),
      area: f.area.trim(),
      state: f.state.trim(),
      landmark: f.landmark.trim(),
      instructions: f.instructions.trim() || undefined,
    });
    setLabel('');
    form.reset();
    setShowForm(false);
  };

  return (
    <Page title={t('myAddresses')} contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32 }}>
      <View style={{ gap: 12 }}>
        {addresses.map((a) => (
          <Card key={a.id} style={{ flexDirection: 'row', gap: 12 }}>
            <MapPin size={16} color={C.goldDark} style={{ marginTop: 2 }} />
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Txt style={{ fontSize: 14, fontWeight: '600' }}>{a.label}</Txt>
                {a.isDefault && <Badge tone="gold">{t('addressesDefault')}</Badge>}
              </View>
              <Txt style={{ fontSize: 12, color: ink(0.5), marginTop: 2 }}>{a.doorNo ? a.line1 : `${a.line1}, ${a.city} - ${a.pincode}`}</Txt>
              <View style={{ flexDirection: 'row', gap: 16, marginTop: 8 }}>
                {!a.isDefault && (
                  <Pressable onPress={() => setDefaultAddress(a.id)}>
                    <Txt style={{ fontSize: 11, fontWeight: '600', color: C.goldDark }}>{t('addressesSetDefault')}</Txt>
                  </Pressable>
                )}
                <Pressable onPress={() => removeAddress(a.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Trash2 size={11} color={C.blush} />
                  <Txt style={{ fontSize: 11, fontWeight: '600', color: C.blush }}>{t('addressesRemove')}</Txt>
                </Pressable>
              </View>
            </View>
          </Card>
        ))}
      </View>

      {showForm ? (
        <Card style={{ marginTop: 16, gap: 10 }}>
          <Field value={label} onChangeText={setLabel} placeholder={t('addressesLabelPlaceholder')} />
          <AddressForm form={form} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}><Button variant="outline" fullWidth onPress={() => { form.reset(); setLabel(''); setShowForm(false); }}>{t('addressesCancel')}</Button></View>
            <View style={{ flex: 1 }}><Button fullWidth disabled={!label.trim() || !form.canSubmit} onPress={save}>{t('addressesSave')}</Button></View>
          </View>
        </Card>
      ) : (
        <Button variant="outline" fullWidth style={{ marginTop: 16 }} onPress={() => setShowForm(true)}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Plus size={15} color={C.royal} />
            <Txt style={{ color: C.royal, fontSize: 14, fontWeight: '500' }}>{t('addressesAddNew')}</Txt>
          </View>
        </Button>
      )}
    </Page>
  );
}