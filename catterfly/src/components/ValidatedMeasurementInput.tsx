// LOCATION: src/components/ValidatedMeasurementInput.tsx   (NEW file)
// One measurement box with REAL-TIME validation:
//   * the value is entered in inches OR centimetres (0.1 precision) and reported to the screen in inches
//   * a keystroke that would push the value ABOVE the configured maximum is refused (the box keeps its last valid value)
//   * below the minimum / missing / unusual / inconsistent values are shown at once, with a clear correction message
//   * − / + step by 0.1 and can never leave the allowed range
//   * the customer's number is never changed behind their back (nothing is rounded, clamped or "fixed" on blur)
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { CheckCircle2, Info, XCircle } from 'lucide-react-native';
import { checkField, fmt, limitsFor, showValue, storeInches, type FieldRule, type Unit } from '../lib/measurementRules';
import { C, ink } from '../theme';
import { Txt } from '../ui';

export const ERROR_RED = '#dc2626';
const STEP = 0.1;
const roundTo1 = (n: number) => Math.round(n * 10) / 10;

export function ValidatedMeasurementInput({
  value, onChange, unit, rule, label, warnings = [],
}: {
  /** the measurement in INCHES (undefined = empty) */
  value?: number;
  onChange: (inches: number | undefined) => void;
  unit: Unit;
  rule: FieldRule;
  label: string;
  /** unusual / inconsistent-with-related-measurement warnings to show under the box */
  warnings?: string[];
}) {
  const lim = limitsFor(rule, unit);
  const [draft, setDraft] = useState(value !== undefined ? fmt(showValue(value, unit)) : '');
  const [blurred, setBlurred] = useState(false);
  const [refused, setRefused] = useState<string | null>(null);
  const lastEmitted = useRef<number | undefined>(value);
  const lastUnit = useRef<Unit>(unit);
  const cur = useRef<number | undefined>(value !== undefined ? showValue(value, unit) : undefined); // current value in the entry unit
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const delay = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // re-sync the text when the value changes from outside (unit switch, jumping between fields)
  useEffect(() => {
    if (lastEmitted.current !== value || lastUnit.current !== unit) {
      lastEmitted.current = value;
      lastUnit.current = unit;
      cur.current = value !== undefined ? showValue(value, unit) : undefined;
      setDraft(value !== undefined ? fmt(showValue(value, unit)) : '');
      setRefused(null);
    }
  }, [value, unit]);

  const stopRepeat = () => {
    if (timer.current) clearInterval(timer.current);
    if (delay.current) clearTimeout(delay.current);
    timer.current = null;
    delay.current = null;
  };
  useEffect(() => () => { stopRepeat(); if (flashTimer.current) clearTimeout(flashTimer.current); }, []);

  const emit = (display: number | undefined) => {
    cur.current = display;
    const inches = display === undefined ? undefined : storeInches(display, unit);
    lastEmitted.current = inches;
    onChange(inches);
  };

  const flash = (msg: string) => {
    setRefused(msg);
    if (flashTimer.current) clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setRefused(null), 3000);
  };

  const onText = (txt: string) => {
    let clean = txt.replace(/[^0-9.]/g, '');
    const dot = clean.indexOf('.');
    if (dot !== -1) clean = clean.slice(0, dot + 1) + clean.slice(dot + 1).replace(/\./g, '').slice(0, 1); // one decimal place (0.1)
    clean = clean.slice(0, 5);
    if (clean === '') { setDraft(''); emit(undefined); return; }
    const n = parseFloat(clean);
    if (Number.isFinite(n) && n > lim.max + 1e-9) {
      flash(`${label} cannot be more than ${fmt(lim.max)} ${unit}.`); // refused: above the configured maximum
      return;
    }
    setRefused(null);
    setDraft(clean);
    emit(Number.isFinite(n) ? n : undefined);
  };

  const step = (dir: 1 | -1) => {
    const start = cur.current ?? roundTo1(showValue((rule.usualMin + rule.usualMax) / 2, unit));
    const next = roundTo1(Math.min(lim.max, Math.max(lim.min, start + dir * STEP)));
    setRefused(null);
    setDraft(fmt(next));
    emit(next);
  };
  const press = (dir: 1 | -1) => {
    step(dir);
    stopRepeat();
    delay.current = setTimeout(() => { timer.current = setInterval(() => step(dir), 90); }, 400);
  };

  const status = checkField(rule, value, unit, label);
  // while the customer is still typing (e.g. "3" on the way to "36") do not shout "too small" yet
  const stillTyping = status.code === 'below_min' && !blurred && cur.current !== undefined && cur.current * 10 <= lim.max;
  const level = stillTyping ? 'typing' : status.level;
  const borderColor = level === 'error' || (level === 'empty' && blurred) ? ERROR_RED : level === 'warning' ? C.goldDark : level === 'ok' ? C.emerald : 'rgba(212,166,97,0.35)';

  const btn = (dir: 1 | -1) => (
    <Pressable
      key={dir}
      onPressIn={() => press(dir)}
      onPressOut={stopRepeat}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={dir === 1 ? `Increase ${label} by 0.1` : `Decrease ${label} by 0.1`}
      style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: '#fff', borderWidth: 1, borderColor: 'rgba(212,166,97,0.35)', alignItems: 'center', justifyContent: 'center' }}
    >
      <Txt style={{ fontSize: 20, color: C.royalDark }}>{dir === 1 ? '+' : '−'}</Txt>
    </Pressable>
  );

  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 20 }}>
        {btn(-1)}
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', width: 140, borderBottomWidth: 2, borderBottomColor: borderColor, paddingBottom: 2 }}>
          <TextInput
            value={draft}
            onChangeText={onText}
            onBlur={() => setBlurred(true)}
            keyboardType="decimal-pad"
            placeholder="--"
            placeholderTextColor={ink(0.25)}
            maxLength={5}
            selectTextOnFocus
            accessibilityLabel={`${label} in ${unit === 'in' ? 'inches' : 'centimetres'}`}
            style={{ fontSize: 30, fontWeight: '600', color: C.royalDark, textAlign: 'center', minWidth: 76, padding: 0 }}
          />
          <Txt style={{ fontSize: 14, color: ink(0.4), marginLeft: 3 }}>{unit}</Txt>
        </View>
        {btn(1)}
      </View>

      <Txt style={{ fontSize: 11, color: ink(0.45), textAlign: 'center', marginTop: 10 }}>
        Allowed range: {fmt(lim.min)}–{fmt(lim.max)} {unit} · type the number, then + / − adjusts by 0.1
      </Txt>

      <View style={{ marginTop: 10, gap: 8 }}>
        {refused && (
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
            <XCircle size={15} color={ERROR_RED} style={{ marginTop: 1 }} />
            <Txt style={{ flex: 1, fontSize: 12, lineHeight: 17, color: ERROR_RED }}>{refused}</Txt>
          </View>
        )}
        {level === 'error' && status.message && (
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
            <XCircle size={15} color={ERROR_RED} style={{ marginTop: 1 }} />
            <Txt style={{ flex: 1, fontSize: 12, lineHeight: 17, color: ERROR_RED }}>{status.message}</Txt>
          </View>
        )}
        {level === 'empty' && blurred && status.message && (
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
            <XCircle size={15} color={ERROR_RED} style={{ marginTop: 1 }} />
            <Txt style={{ flex: 1, fontSize: 12, lineHeight: 17, color: ERROR_RED }}>{status.message}</Txt>
          </View>
        )}
        {warnings.map((w, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start', padding: 10, borderRadius: 12, backgroundColor: 'rgba(212,166,97,0.12)' }}>
            <Info size={15} color={C.goldDark} style={{ marginTop: 1 }} />
            <Txt style={{ flex: 1, fontSize: 12, lineHeight: 17, color: ink(0.75) }}>{w}</Txt>
          </View>
        ))}
        {level === 'ok' && warnings.length === 0 && (
          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center' }}>
            <CheckCircle2 size={14} color={C.emerald} />
            <Txt style={{ fontSize: 12, color: C.emerald }}>Looks good</Txt>
          </View>
        )}
      </View>
    </View>
  );
}