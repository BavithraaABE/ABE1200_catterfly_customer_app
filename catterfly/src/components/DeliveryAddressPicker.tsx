// LOCATION: src/components/DeliveryAddressPicker.tsx   (REPLACE the existing file)
// CHANGE (Checkout order summary): the picker is now used for EVERY order. New optional prop `materialOnly` (default true = old behaviour) only changes the
//         one-line wording: stitched orders say "Your finished outfit will be delivered here."
// Delivery-address step for a MATERIAL-ONLY checkout (Shop Materials -> Add to Cart -> Checkout -> confirm delivery address -> pay).
//   * lists the customer's saved addresses (same list as Profile -> My Addresses) and lets them pick one - the default is pre-selected
//   * lets them add a new address right here (saved to the same list)
//   * the new-address form uses `allowUnverified`: a material-only order is shipped by courier, so it is NOT blocked by the
//     tailoring / representative service-area check (material orders stay available independently of tailoring availability).
//   * asks for NO measurements, representative booking, design or stitching details.
import React, { useEffect, useState } from 'react';
import { Check, MapPin, Plus } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { AddressForm, useAddressForm } from './AddressForm';
import { useUser } from '../contexts/UserContext';
import { useLanguage } from '../contexts/LanguageContext';
import type { Address } from '../types';
import { C, gld, ink, roy } from '../theme';
import { Button, Txt } from '../ui';

const LABELS = ['Home', 'Work', 'Other'] as const;

/** One readable line for any saved address (older addresses only have line1 + city + pincode). */
export function addressLine(a: Address): string {
  return a.doorNo ? a.line1 : [a.line1, a.city].filter(Boolean).join(', ') + (a.pincode ? ` - ${a.pincode}` : '');
}

export function DeliveryAddressPicker({ selectedId, onSelect, materialOnly = true }: { selectedId: string | null; onSelect: (id: string) => void; materialOnly?: boolean }) {
  const { addresses, addAddress } = useUser();
  const { language } = useLanguage();
  const ta = language === 'ta';
  const [adding, setAdding] = useState(false);
  const [label, setLabel] = useState<(typeof LABELS)[number]>('Home');
  const form = useAddressForm({}, { allowUnverified: true });

  const copy = {
    title: ta ? 'டெலிவரி முகவரி' : 'Delivery address',
    sub: materialOnly
      ? (ta ? 'உங்கள் துணி இந்த முகவரிக்கு அனுப்பப்படும்.' : 'Your unstitched material will be delivered here.')
      : (ta ? 'உங்கள் தைத்த ஆடை இந்த முகவரிக்கு அனுப்பப்படும்.' : 'Your finished outfit will be delivered here.'),
    def: ta ? 'இயல்புநிலை' : 'Default',
    add: ta ? 'புதிய முகவரியை சேர்க்கவும்' : 'Add a new address',
    none: ta ? 'சேமித்த முகவரி இல்லை. டெலிவரிக்கு ஒன்றை சேர்க்கவும்.' : 'No saved address yet. Add one to continue.',
    save: ta ? 'முகவரியை சேமி & பயன்படுத்து' : 'Save & deliver here',
    cancel: ta ? 'ரத்து செய்' : 'Cancel',
  };

  // keep a valid selection: default address first, otherwise the first saved one
  useEffect(() => {
    if (selectedId && addresses.some((a) => a.id === selectedId)) return;
    const pick = addresses.find((a) => a.isDefault) ?? addresses[0];
    if (pick) onSelect(pick.id);
  }, [addresses, selectedId, onSelect]);

  const save = () => {
    form.markTouched();
    if (!form.canSubmit) return;
    const f = form.fields;
    const id = `a${Date.now()}`;
    addAddress({
      id, label, line1: form.fullAddress, city: f.city.trim(), pincode: f.pincode,
      doorNo: f.doorNo.trim(), building: f.building.trim(), street: f.street.trim(), area: f.area.trim(),
      state: f.state.trim(), landmark: f.landmark.trim(), instructions: f.instructions.trim() || undefined,
      isDefault: addresses.length === 0,
    });
    onSelect(id);
    form.reset();
    setAdding(false);
  };

  return (
    <View style={{ marginBottom: 22, borderRadius: 16, borderWidth: 1, borderColor: gld(0.35), backgroundColor: '#fff', padding: 14 }}>
      <Txt style={{ fontSize: 13, fontWeight: '700', color: C.royalDark }}>{copy.title}</Txt>
      <Txt style={{ fontSize: 11.5, color: ink(0.5), marginTop: 2, marginBottom: 10 }}>{copy.sub}</Txt>

      {addresses.length === 0 && !adding && <Txt style={{ fontSize: 12, color: ink(0.55), marginBottom: 10 }}>{copy.none}</Txt>}

      <View style={{ gap: 8 }}>
        {addresses.map((a) => {
          const on = a.id === selectedId;
          return (
            <Pressable
              key={a.id}
              onPress={() => onSelect(a.id)}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              style={{ flexDirection: 'row', gap: 10, borderRadius: 12, borderWidth: 1, borderColor: on ? C.gold : roy(0.1), backgroundColor: on ? gld(0.1) : '#fff', padding: 12 }}
            >
              <MapPin size={16} color={C.goldDark} style={{ marginTop: 2 }} />
              <View style={{ flex: 1 }}>
                <Txt style={{ fontSize: 13, fontWeight: '600' }}>{a.label}{a.isDefault ? `  ·  ${copy.def}` : ''}</Txt>
                <Txt style={{ fontSize: 12, color: ink(0.6), marginTop: 3, lineHeight: 17 }}>{addressLine(a)}</Txt>
                {!!a.instructions && <Txt style={{ fontSize: 11, color: ink(0.45), marginTop: 3 }}>{a.instructions}</Txt>}
              </View>
              {on && <Check size={16} color={C.goldDark} />}
            </Pressable>
          );
        })}
      </View>

      {adding ? (
        <View style={{ marginTop: 14, gap: 14 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {LABELS.map((l) => (
              <Pressable key={l} onPress={() => setLabel(l)} style={{ paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, borderWidth: 1, borderColor: label === l ? C.gold : roy(0.15), backgroundColor: label === l ? gld(0.12) : '#fff' }}>
                <Txt style={{ fontSize: 12, fontWeight: label === l ? '700' : '500', color: C.royalDark }}>{l}</Txt>
              </Pressable>
            ))}
          </View>
          <AddressForm form={form} />
          <Button fullWidth onPress={save}>{copy.save}</Button>
          <Button fullWidth variant="outline" onPress={() => { form.reset(); setAdding(false); }}>{copy.cancel}</Button>
        </View>
      ) : (
        <Pressable onPress={() => setAdding(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 }}>
          <Plus size={14} color={C.royal} />
          <Txt style={{ fontSize: 12.5, fontWeight: '700', color: C.royal }}>{copy.add}</Txt>
        </Pressable>
      )}
    </View>
  );
}