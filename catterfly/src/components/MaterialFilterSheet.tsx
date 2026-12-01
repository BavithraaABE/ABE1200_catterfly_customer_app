// LOCATION: src/components/MaterialFilterSheet.tsx   (NEW file)
// Filter sheet for the Shop Materials screen: fabric category, colour, price range, design / print type, availability, offers.
import React from 'react';
import { Pressable, View } from 'react-native';
import { X } from 'lucide-react-native';
import { ColorPalettePicker } from './ColorPalettePicker';
import { AVAILABILITY_OPTIONS, countMaterialFilters, MATERIAL_PRICE_BANDS, type MaterialFacets, type MaterialFilters, type MaterialListFilterKey } from '../lib/materialSearch';
import { C, ink, roy } from '../theme';
import { Button, Sheet, Txt } from '../ui';

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={{ borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: on ? C.royal : '#fff', borderWidth: on ? 0 : 1, borderColor: roy(0.15) }}>
      <Txt style={{ fontSize: 12, fontWeight: '500', color: on ? C.goldLight : ink(0.7) }}>{label}</Txt>
    </Pressable>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ marginTop: 18 }}>
      <Txt style={{ fontSize: 12, fontWeight: '700', color: ink(0.55), letterSpacing: 0.6, textTransform: 'uppercase', marginBottom: 10 }}>{title}</Txt>
      {children}
    </View>
  );
}

const Wrap = ({ children }: { children: React.ReactNode }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>;

export function MaterialFilterSheet({
  filters,
  facets,
  resultCount,
  onToggle,
  onOffersOnly,
  onClear,
  onClose,
}: {
  filters: MaterialFilters;
  facets: MaterialFacets;
  resultCount: number;
  onToggle: (key: MaterialListFilterKey, value: string) => void;
  onOffersOnly: (on: boolean) => void;
  onClear: () => void;
  onClose: () => void;
}) {
  const count = countMaterialFilters(filters);
  const list = (key: 'fabricCategory' | 'print', values: string[]) => (
    <Wrap>
      {values.map((v) => (
        <Chip key={v} label={v} on={filters[key].includes(v)} onPress={() => onToggle(key, v)} />
      ))}
    </Wrap>
  );

  return (
    <Sheet visible onClose={onClose} maxHeight={0.9}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Txt display style={{ fontSize: 18, fontWeight: '600' }}>Filters</Txt>
        <Pressable onPress={onClose} accessibilityLabel="Close filters" style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: roy(0.05), alignItems: 'center', justifyContent: 'center' }}>
          <X size={14} color={ink(0.5)} />
        </Pressable>
      </View>

      <Section title="Availability">
        <Wrap>
          {AVAILABILITY_OPTIONS.map((a) => (
            <Chip key={a.id} label={a.label} on={filters.availability.includes(a.id)} onPress={() => onToggle('availability', a.id)} />
          ))}
        </Wrap>
      </Section>

      {facets.hasOffers && (
        <Section title="Offers & discounts">
          <Wrap>
            <Chip label="On offer / discounted" on={filters.offersOnly} onPress={() => onOffersOnly(!filters.offersOnly)} />
          </Wrap>
        </Section>
      )}

      {facets.fabricCategory.length > 0 && <Section title="Fabric category">{list('fabricCategory', facets.fabricCategory)}</Section>}

      <Section title="Colour">
        <ColorPalettePicker selected={filters.colour} catalogueIds={facets.colour} onToggle={(v) => onToggle('colour', v)} />
      </Section>

      <Section title="Price range (per metre)">
        <Wrap>
          {MATERIAL_PRICE_BANDS.map((b) => (
            <Chip key={b.id} label={b.label} on={filters.price.includes(b.id)} onPress={() => onToggle('price', b.id)} />
          ))}
        </Wrap>
      </Section>

      {facets.print.length > 0 && <Section title="Design / print type">{list('print', facets.print)}</Section>}

      <View style={{ flexDirection: 'row', gap: 12, marginTop: 24 }}>
        <Pressable
          onPress={onClear}
          disabled={count === 0}
          style={{ flex: 1, borderRadius: 999, paddingVertical: 13, alignItems: 'center', borderWidth: 1, borderColor: roy(0.2), opacity: count === 0 ? 0.4 : 1 }}
        >
          <Txt style={{ fontSize: 14, fontWeight: '500', color: ink(0.7) }}>Clear all</Txt>
        </Pressable>
        <View style={{ flex: 1.4 }}>
          <Button fullWidth onPress={onClose}>{`Show ${resultCount} material${resultCount === 1 ? '' : 's'}`}</Button>
        </View>
      </View>
    </Sheet>
  );
}