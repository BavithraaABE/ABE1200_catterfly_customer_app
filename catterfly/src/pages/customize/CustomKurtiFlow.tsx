// LOCATION: src/pages/customize/CustomChudiFlow.tsx
// Chudi Made-to-Measure Atelier: pattern selections -> measurement workflow -> order review.
// Uses the selected Chudi catalogue item as the base design and preserves the existing app UI system.
import React, { useState } from 'react';
import { ChevronLeft, Check, Ruler, Scissors } from 'lucide-react-native';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Page } from '../../components/layout';
import { useCart } from '../../contexts/CartContext';
import { useNavigate } from '../../nav/router';
import { C, gld, ink, roy } from '../../theme';
import { Button, Txt } from '../../ui';
import type { Design } from '../../types';

type ChoiceGroup = {
  key: string;
  title: string;
  subtitle: string;
  options: string[];
};

const GROUPS: ChoiceGroup[] = [
  {
    key: 'neckline',
    title: 'Neckline pattern',
    subtitle: 'Choose the neckline finish for your Chudi top',
    options: ['Round Neck', 'V-Neck', 'Boat Neck', 'Square Neck', 'Sweetheart Neck', 'Collar Neck'],
  },
  {
    key: 'sleeve',
    title: 'Sleeve pattern',
    subtitle: 'Select the sleeve style you prefer',
    options: ['Sleeveless', 'Short Sleeve', 'Elbow Sleeve', 'Three-quarter Sleeve', 'Full Sleeve', 'Puff Sleeve'],
  },
  {
    key: 'topLength',
    title: 'Top length',
    subtitle: 'Choose the kurta / top length',
    options: ['Short', 'Hip Length', 'Knee Length', 'Calf Length', 'Anarkali Length'],
  },
  {
    key: 'bottom',
    title: 'Bottom pattern',
    subtitle: 'Select the matching bottom style',
    options: ['Churidar', 'Straight Pant', 'Palazzo', 'Patiala', 'Salwar'],
  },
  {
    key: 'lining',
    title: 'Lining & finish',
    subtitle: 'Choose the finishing preference',
    options: ['With Lining', 'Without Lining', 'As Recommended by Tailor'],
  },
];

function ChoiceTile({
  title,
  selected,
  onPress,
}: {
  title: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={{ width: '48%' }}>
      <View
        style={{
          minHeight: 54,
          borderRadius: 13,
          borderWidth: selected ? 1.7 : 1,
          borderColor: selected ? C.gold : roy(0.14),
          backgroundColor: selected ? 'rgba(233,201,141,0.16)' : '#fff',
          paddingHorizontal: 12,
          paddingVertical: 12,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <View
          style={{
            width: 19,
            height: 19,
            borderRadius: 10,
            borderWidth: 1,
            borderColor: selected ? C.goldDark : ink(0.25),
            backgroundColor: selected ? C.gold : 'transparent',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {selected && <Check size={12} color={C.royalDark} />}
        </View>
        <Txt style={{ flex: 1, color: selected ? C.royal : ink(0.72), fontSize: 12, fontWeight: selected ? '700' : '500' }}>
          {title}
        </Txt>
      </View>
    </Pressable>
  );
}

export default function CustomChudiFlow() {
  const insets = useSafeAreaInsets();
  const navigate = useNavigate();
  const { selectedDesign, selectDesign, setOrderMode } = useCart();
  const [step, setStep] = useState(0);
  const [choices, setChoices] = useState<Record<string, string>>({});

  const current = GROUPS[step];
  const complete = GROUPS.every((g) => !!choices[g.key]);
  const chosenCount = Object.keys(choices).length;

  const choose = (value: string) => {
    setChoices((old) => ({ ...old, [current.key]: value }));
  };

  const goNext = () => {
    if (!choices[current.key]) return;
    if (step < GROUPS.length - 1) {
      setStep((s) => s + 1);
      return;
    }
    if (!selectedDesign || selectedDesign.category !== 'Chudi') return;

    const customDetails = [
      ...(selectedDesign.customDetails ?? []),
      ...GROUPS.map((g) => ({
        label: g.title,
        value: choices[g.key],
      })),
    ];
    const customized: Design = {
      ...selectedDesign,
      id: `${selectedDesign.id}-atelier-${Date.now()}`,
      name: `Custom ${selectedDesign.name}`,
      isCustom: true,
      customDetails,
      availableOptions: GROUPS.map((g) => g.title),
    };

    selectDesign(customized);
    setOrderMode('stitch');
    // MeasurementChoice now handles saved measurements / appointment / self measurement.
    navigate('/measurement-choice');
  };

  const goBack = () => {
    if (step > 0) setStep((s) => s - 1);
    else navigate(-1);
  };

  if (!selectedDesign || selectedDesign.category !== 'Chudi') {
    return (
      <Page title="Chudi Customization" contentStyle={{ padding: 24 }}>
        <Txt style={{ color: ink(0.65), lineHeight: 21 }}>
          Select a Chudi design first, then choose Start Customization to begin your Made-to-Measure order.
        </Txt>
        <Button fullWidth style={{ marginTop: 20 }} onPress={() => navigate('/designs?cat=Chudi')}>
          Browse Chudi Designs
        </Button>
      </Page>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.ivory, paddingTop: insets.top }}>
      <StatusBar style="dark" />
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          paddingHorizontal: 14,
          paddingVertical: 13,
          borderBottomWidth: 1,
          borderBottomColor: gld(0.2),
          backgroundColor: 'rgba(253,246,236,0.96)',
        }}
      >
        <Pressable
          onPress={goBack}
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            backgroundColor: '#fff',
            borderWidth: 1,
            borderColor: gld(0.45),
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <ChevronLeft size={18} color={C.royal} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Txt display style={{ color: C.royal, fontSize: 17, fontWeight: '700' }}>Customize Your Chudi</Txt>
          <Txt style={{ color: ink(0.48), fontSize: 10, marginTop: 2 }}>{selectedDesign.name}</Txt>
        </View>
        <Txt style={{ color: C.goldDark, fontSize: 11, fontWeight: '700' }}>{step + 1}/{GROUPS.length}</Txt>
      </View>

      <View style={{ paddingHorizontal: 20, paddingTop: 16, gap: 8 }}>
        <View style={{ height: 4, borderRadius: 3, backgroundColor: roy(0.1), overflow: 'hidden' }}>
          <View style={{ height: 4, width: `${((step + 1) / GROUPS.length) * 100}%`, borderRadius: 3, backgroundColor: C.gold }} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 }}>
          <Scissors size={16} color={C.goldDark} />
          <Txt style={{ color: C.goldDark, fontSize: 10, fontWeight: '700', letterSpacing: 1.2 }}>MADE-TO-MEASURE ATELIER</Txt>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 18, paddingBottom: 28 }}>
        <Txt display style={{ color: C.royal, fontSize: 21, fontWeight: '700' }}>{current.title}</Txt>
        <Txt style={{ color: ink(0.55), fontSize: 12, lineHeight: 18, marginTop: 5, marginBottom: 16 }}>{current.subtitle}</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 }}>
          {current.options.map((option) => (
            <ChoiceTile
              key={option}
              title={option}
              selected={choices[current.key] === option}
              onPress={() => choose(option)}
            />
          ))}
        </View>

        <View style={{ marginTop: 24, borderRadius: 16, borderWidth: 1, borderColor: gld(0.35), backgroundColor: '#fff', padding: 14, gap: 8 }}>
          <Txt style={{ color: C.royal, fontSize: 12, fontWeight: '700' }}>Your selections</Txt>
          {GROUPS.map((g) => (
            <View key={g.key} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
              <Txt style={{ color: ink(0.52), fontSize: 11, flex: 1 }}>{g.title}</Txt>
              <Txt style={{ color: choices[g.key] ? C.royal : ink(0.3), fontSize: 11, fontWeight: '600', flex: 1, textAlign: 'right' }}>
                {choices[g.key] ?? 'Not selected'}
              </Txt>
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: Math.max(insets.bottom, 14), borderTopWidth: 1, borderTopColor: gld(0.18), backgroundColor: C.ivory }}>
        <Button fullWidth disabled={!choices[current.key]} onPress={goNext}>
          {step === GROUPS.length - 1 ? 'Continue to Measurements' : 'Save & Continue'}
        </Button>
        <Txt style={{ color: ink(0.4), fontSize: 10, textAlign: 'center', marginTop: 8 }}>
          {chosenCount} of {GROUPS.length} pattern choices completed
        </Txt>
      </View>
    </View>
  );
}
