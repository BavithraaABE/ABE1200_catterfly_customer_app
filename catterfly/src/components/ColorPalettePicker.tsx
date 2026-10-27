// LOCATION: src/components/ColorPalettePicker.tsx   (NEW file)
import React, { useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, ScrollView, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Check, Plus, X } from 'lucide-react-native';
import { COLOR_SWATCHES, PALETTE_FAMILIES, describeColour, hslToHex, isLightColour } from '../data/colors';
import { C, ink, roy } from '../theme';
import { Txt } from '../ui';

const CATALOGUE_TAB = 'catalogue';
const CUSTOM_TAB = 'custom';

function Dot({ hex, name, on, size = 38, onPress }: { hex: string; name: string; on: boolean; size?: number; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityLabel={name} style={{ width: 62, alignItems: 'center', marginBottom: 12, gap: 5 }}>
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: hex, alignItems: 'center', justifyContent: 'center', borderWidth: on ? 2.5 : 1, borderColor: on ? C.gold : roy(0.15) }}>
        {on && <Check size={15} color={isLightColour(hex) ? C.royalDark : '#fff'} />}
      </View>
      <Txt numberOfLines={1} style={{ fontSize: 10, color: on ? C.royalDark : ink(0.65), fontWeight: on ? '600' : '400', textAlign: 'center' }}>{name}</Txt>
    </Pressable>
  );
}

function Slider({ label, value, onChange, colors }: { label: string; value: number; onChange: (v: number) => void; colors: string[] }) {
  const [w, setW] = useState(1);
  const width = useRef(1);
  const startX = useRef(0);
  const cb = useRef(onChange);
  cb.current = onChange;
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (e) => {
          startX.current = e.nativeEvent.locationX;
          cb.current(Math.min(1, Math.max(0, startX.current / width.current)));
        },
        onPanResponderMove: (_, g) => cb.current(Math.min(1, Math.max(0, (startX.current + g.dx) / width.current))),
      }),
    [],
  );
  return (
    <View style={{ marginTop: 12 }}>
      <Txt style={{ fontSize: 11, color: ink(0.55), marginBottom: 6 }}>{label}</Txt>
      <View
        {...pan.panHandlers}
        onLayout={(e) => { width.current = e.nativeEvent.layout.width || 1; setW(width.current); }}
        style={{ height: 30, justifyContent: 'center' }}
      >
        <LinearGradient pointerEvents="none" colors={colors as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 16, borderRadius: 8, borderWidth: 1, borderColor: roy(0.12) }} />
        <View pointerEvents="none" style={{ position: 'absolute', left: Math.max(0, value * w - 13), width: 26, height: 26, borderRadius: 13, backgroundColor: '#fff', borderWidth: 3, borderColor: C.royal, top: 2 }} />
      </View>
    </View>
  );
}

const HUES = [0, 60, 120, 180, 240, 300, 360].map((h) => hslToHex(h, 1, 0.5));

/**
 * Full colour picker for the Designs filter:
 *  - "In stock" tab: swatches that actually exist in the catalogue
 *  - one tab per colour family (reds, pinks, greens ... neutrals) with many shades
 *  - "Custom" tab: hue / saturation / lightness sliders for any colour
 * Selected values are base swatch ids or '#rrggbb' strings (see `baseIdForColour`).
 */
export function ColorPalettePicker({ selected, catalogueIds, onToggle }: { selected: string[]; catalogueIds: string[]; onToggle: (value: string) => void }) {
  const [tab, setTab] = useState<string>(catalogueIds.length ? CATALOGUE_TAB : PALETTE_FAMILIES[0].id);
  const [h, setH] = useState(0.92);
  const [s, setS] = useState(0.7);
  const [l, setL] = useState(0.5);
  const custom = hslToHex(h * 360, s, l);
  const isOn = (v: string) => selected.some((x) => x.toLowerCase() === v.toLowerCase());

  const Tab = ({ id, label }: { id: string; label: string }) => (
    <Pressable onPress={() => setTab(id)} style={{ borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7, backgroundColor: tab === id ? C.royal : '#fff', borderWidth: tab === id ? 0 : 1, borderColor: roy(0.15) }}>
      <Txt style={{ fontSize: 12, fontWeight: '500', color: tab === id ? C.goldLight : ink(0.7) }}>{label}</Txt>
    </Pressable>
  );

  return (
    <View>
      {selected.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
          {selected.map((v) => {
            const d = describeColour(v);
            return (
              <Pressable key={v} onPress={() => onToggle(v)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, paddingLeft: 6, paddingRight: 10, paddingVertical: 5, backgroundColor: roy(0.06), borderWidth: 1, borderColor: roy(0.12) }}>
                <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: d.hex, borderWidth: 1, borderColor: roy(0.2) }} />
                <Txt style={{ fontSize: 11.5, fontWeight: '500', color: ink(0.8) }}>{d.name}</Txt>
                <X size={11} color={ink(0.5)} />
              </Pressable>
            );
          })}
        </View>
      )}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 14 }}>
        {catalogueIds.length > 0 && <Tab id={CATALOGUE_TAB} label="In catalogue" />}
        {PALETTE_FAMILIES.map((f) => <Tab key={f.id} id={f.id} label={f.name} />)}
        <Tab id={CUSTOM_TAB} label="Custom" />
      </ScrollView>

      {tab === CATALOGUE_TAB && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {catalogueIds.map((id) => {
            const sw = COLOR_SWATCHES.find((c) => c.id === id);
            return sw ? <Dot key={id} hex={sw.hex} name={sw.name} on={isOn(id)} onPress={() => onToggle(id)} /> : null;
          })}
        </View>
      )}

      {PALETTE_FAMILIES.filter((f) => f.id === tab).map((f) => (
        <View key={f.id} style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {f.shades.map((sh) => <Dot key={sh.hex} hex={sh.hex} name={sh.name} on={isOn(sh.hex)} onPress={() => onToggle(sh.hex)} />)}
        </View>
      ))}

      {tab === CUSTOM_TAB && (
        <View>
          <Slider label="Hue" value={h} onChange={setH} colors={HUES} />
          <Slider label="Intensity" value={s} onChange={setS} colors={[hslToHex(h * 360, 0, l), hslToHex(h * 360, 1, l)]} />
          <Slider label="Lightness" value={l} onChange={setL} colors={['#000000', hslToHex(h * 360, s, 0.5), '#ffffff']} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 16 }}>
            <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: custom, borderWidth: 1, borderColor: roy(0.2) }} />
            <Txt mono style={{ fontSize: 13, color: ink(0.7), flex: 1 }}>{custom.toUpperCase()}</Txt>
            <Pressable
              onPress={() => !isOn(custom) && onToggle(custom)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: C.royal }}
            >
              <Plus size={14} color={C.goldLight} />
              <Txt style={{ fontSize: 12, fontWeight: '600', color: C.goldLight }}>Add colour</Txt>
            </Pressable>
          </View>
          <Txt style={{ fontSize: 11, color: ink(0.45), marginTop: 10 }}>Designs closest to your colour will be shown.</Txt>
        </View>
      )}
    </View>
  );
}