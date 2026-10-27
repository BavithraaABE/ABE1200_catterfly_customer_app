// LOCATION: src/components/MeasurementStepper.tsx   (NEW file)
// Number entry for a measurement: type the whole number directly (e.g. 35), then use − / + to nudge it
// by 0.1 (35.1, 35.2, 35.3 …). Press and hold − / + to keep stepping.
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { C, ink } from '../theme';
import { Txt } from '../ui';

export const STEP = 0.1;
export const MIN_VALUE = 2;
export const MAX_VALUE = 60;

const round1 = (n: number) => Math.round(n * 10) / 10;
const clamp = (n: number) => Math.min(MAX_VALUE, Math.max(MIN_VALUE, n));

export function MeasurementStepper({
  value, onChange, unit = 'in', size = 'lg', startAt = 30,
}: {
  value?: number;
  onChange: (n: number | undefined) => void;
  unit?: string;
  size?: 'lg' | 'sm';
  /** Where "+" / "−" begin when the box is still empty. */
  startAt?: number;
}) {
  const lg = size === 'lg';
  const [draft, setDraft] = useState(value !== undefined ? String(value) : '');
  const latest = useRef<number | undefined>(value);
  latest.current = value;
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const delay = useRef<ReturnType<typeof setTimeout> | null>(null);

  // keep the box in sync when the value changes from outside (e.g. switching garment)
  useEffect(() => {
    if (value === undefined) setDraft('');
  }, [value]);

  const stopRepeat = () => {
    if (timer.current) clearInterval(timer.current);
    if (delay.current) clearTimeout(delay.current);
    timer.current = null; delay.current = null;
  };
  useEffect(() => stopRepeat, []);

  const step = (dir: 1 | -1) => {
    const cur = latest.current ?? startAt;
    const next = round1(clamp(cur + dir * STEP));
    latest.current = next;
    setDraft(next.toFixed(1));
    onChange(next);
  };
  const press = (dir: 1 | -1) => {
    step(dir);
    stopRepeat();
    delay.current = setTimeout(() => { timer.current = setInterval(() => step(dir), 90); }, 400);
  };

  const onText = (txt: string) => {
    // digits and a single dot, at most one decimal place
    let clean = txt.replace(/[^0-9.]/g, '');
    const dot = clean.indexOf('.');
    if (dot !== -1) clean = clean.slice(0, dot + 1) + clean.slice(dot + 1).replace(/\./g, '').slice(0, 1);
    clean = clean.slice(0, 5);
    setDraft(clean);
    const n = parseFloat(clean);
    onChange(Number.isFinite(n) ? n : undefined);
  };
  const onBlur = () => {
    if (value === undefined) { setDraft(''); return; }
    const fixed = round1(clamp(value));
    setDraft(String(fixed));
    if (fixed !== value) onChange(fixed);
  };

  const btn = lg ? 48 : 36;
  // a plain render function (not a component) so the pressed button is not remounted while holding
  const renderBtn = (dir: 1 | -1) => (
    <Pressable
      key={dir}
      onPressIn={() => press(dir)}
      onPressOut={stopRepeat}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={dir === 1 ? 'Increase by 0.1' : 'Decrease by 0.1'}
      style={{ width: btn, height: btn, borderRadius: btn / 2, backgroundColor: '#fff', borderWidth: 1, borderColor: 'rgba(212,166,97,0.35)', alignItems: 'center', justifyContent: 'center' }}
    >
      <Txt style={{ fontSize: lg ? 20 : 17, color: C.royalDark }}>{dir === 1 ? '+' : '−'}</Txt>
    </Pressable>
  );

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: lg ? 20 : 8 }}>
      {renderBtn(-1)}
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', width: lg ? 130 : 74, borderBottomWidth: 1.5, borderBottomColor: draft ? C.gold : 'rgba(212,166,97,0.35)', paddingBottom: 2 }}>
        <TextInput
          value={draft}
          onChangeText={onText}
          onBlur={onBlur}
          keyboardType="decimal-pad"
          placeholder="--"
          placeholderTextColor={ink(0.25)}
          maxLength={5}
          selectTextOnFocus
          style={{ fontSize: lg ? 30 : 16, fontWeight: '600', color: C.royalDark, textAlign: 'center', minWidth: lg ? 70 : 38, padding: 0 }}
        />
        <Txt style={{ fontSize: lg ? 14 : 11, color: ink(0.4), marginLeft: 3 }}>{unit}</Txt>
      </View>
      {renderBtn(1)}
    </View>
  );
}