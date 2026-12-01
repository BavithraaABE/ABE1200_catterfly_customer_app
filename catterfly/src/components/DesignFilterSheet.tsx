// LOCATION: src/components/DesignFilterSheet.tsx   (REPLACE the existing file)
// CHANGE: + "On offer" chip (Offers & discounts filter).
import React from 'react';
import { Pressable, View } from 'react-native';
import { X } from 'lucide-react-native';
import { ColorPalettePicker } from './ColorPalettePicker';
import { PRICE_BANDS, useCatalogue, type ListFilterKey } from '../contexts/CatalogueContext';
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

/** Neck, Sleeve, Occasion, Fabric, Colour, Style, Price + Trending/Bridal/On offer. (Garment = the category tabs on the Designs page.) */
export function DesignFilterSheet({ onClose, resultCount }: { onClose: () => void; resultCount: number }) {
  const { filters, facets, toggleFilter, setFlag, clearFilters, activeFilterCount } = useCatalogue();

  const list = (key: ListFilterKey, values: string[]) => (
    <Wrap>
      {values.map((v) => (
        <Chip key={v} label={v} on={filters[key].includes(v)} onPress={() => toggleFilter(key, v)} />
      ))}
    </Wrap>
  );

  return (
    <Sheet visible onClose={onClose} maxHeight={0.9}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Txt display style={{ fontSize: 18, fontWeight: '600' }}>Filters</Txt>
        <Pressable onPress={onClose} style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: roy(0.05), alignItems: 'center', justifyContent: 'center' }}>
          <X size={14} color={ink(0.5)} />
        </Pressable>
      </View>

      <View style={{ marginTop: 14, flexDirection: 'row', gap: 8 }}>
        <Chip label="Trending" on={filters.trendingOnly} onPress={() => setFlag('trendingOnly', !filters.trendingOnly)} />
        <Chip label="Bridal" on={filters.bridalOnly} onPress={() => setFlag('bridalOnly', !filters.bridalOnly)} />
        <Chip label="On offer" on={filters.offersOnly} onPress={() => setFlag('offersOnly', !filters.offersOnly)} />
      </View>

      {facets.occasion.length > 0 && <Section title="Occasion">{list('occasion', facets.occasion)}</Section>}
      {facets.neck.length > 0 && <Section title="Neck">{list('neck', facets.neck)}</Section>}
      {facets.sleeve.length > 0 && <Section title="Sleeve">{list('sleeve', facets.sleeve)}</Section>}
      {facets.fabric.length > 0 && (
        <Section title="Fabric">
          <Wrap>
            {facets.fabric.map((f) => (
              <Chip key={f.id} label={f.name} on={filters.fabric.includes(f.id)} onPress={() => toggleFilter('fabric', f.id)} />
            ))}
          </Wrap>
        </Section>
      )}
      <Section title="Colour">
        <ColorPalettePicker selected={filters.colour} catalogueIds={facets.colour} onToggle={(v) => toggleFilter('colour', v)} />
      </Section>
      {facets.style.length > 0 && <Section title="Style">{list('style', facets.style)}</Section>}
      <Section title="Price">
        <Wrap>
          {PRICE_BANDS.map((b) => (
            <Chip key={b.id} label={b.label} on={filters.price.includes(b.id)} onPress={() => toggleFilter('price', b.id)} />
          ))}
        </Wrap>
      </Section>

      <View style={{ flexDirection: 'row', gap: 12, marginTop: 24 }}>
        <Pressable
          onPress={clearFilters}
          disabled={activeFilterCount === 0}
          style={{ flex: 1, borderRadius: 999, paddingVertical: 13, alignItems: 'center', borderWidth: 1, borderColor: roy(0.2), opacity: activeFilterCount === 0 ? 0.4 : 1 }}
        >
          <Txt style={{ fontSize: 14, fontWeight: '500', color: ink(0.7) }}>Clear all</Txt>
        </Pressable>
        <View style={{ flex: 1.4 }}>
          <Button fullWidth onPress={onClose}>{`Show ${resultCount} design${resultCount === 1 ? '' : 's'}`}</Button>
        </View>
      </View>
    </Sheet>
  );
}