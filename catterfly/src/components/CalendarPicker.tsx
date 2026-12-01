// LOCATION: src/components/CalendarPicker.tsx   (NEW file)
import React, { useMemo, useState } from 'react';
import { CalendarDays, Check, ChevronLeft, ChevronRight, X } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { C, gld, ink, roy } from '../theme';
import { Button, Sheet, Txt } from '../ui';

/**
 * Self-contained calendar (no extra package needed).
 * Dates are exchanged as text: "DD/MM/YYYY", or "DD/MM" when the year is left out (allowNoYear).
 * Tap the month/year title to jump to a month or year quickly — handy for choosing a date of birth.
 */

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const pad = (n: number) => String(n).padStart(2, '0');

export interface PickedDate { d: number; m: number; y?: number }

export function parseDate(v?: string): PickedDate | null {
  if (!v) return null;
  const p = v.split('/').map(Number);
  if (p.length === 2 && p[0] && p[1]) return { d: p[0], m: p[1] };
  if (p.length === 3 && p[0] && p[1] && p[2]) return { d: p[0], m: p[1], y: p[2] };
  return null;
}
export const formatDate = ({ d, m, y }: PickedDate) => (y ? `${pad(d)}/${pad(m)}/${y}` : `${pad(d)}/${pad(m)}`);

/** Look of a tappable date "field" that opens the calendar. */
export function DateField({ value, placeholder, onPress, invalid }: { value?: string; placeholder: string; onPress: () => void; invalid?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: invalid ? '#fca5a5' : roy(0.12), borderRadius: 12, backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 13 }}>
      <CalendarDays size={16} color={C.goldDark} />
      <Txt style={{ flex: 1, fontSize: 14, color: value ? C.royalDark : ink(0.35) }}>{value || placeholder}</Txt>
      <ChevronRight size={15} color={ink(0.3)} />
    </Pressable>
  );
}

export function CalendarPicker({
  title,
  value,
  onSelect,
  onClose,
  maxToday = false,
  allowNoYear = false,
}: {
  title: string;
  value?: string;
  onSelect: (v: string) => void;
  onClose: () => void;
  /** Block future dates (date of birth). */
  maxToday?: boolean;
  /** Let the customer pick just day + month (e.g. a birthday where the year doesn't matter). */
  allowNoYear?: boolean;
}) {
  const today = new Date();
  const ty = today.getFullYear();
  const initial = parseDate(value);
  const startYear = initial?.y ?? (maxToday ? ty - 25 : ty);

  const [viewY, setViewY] = useState(startYear);
  const [viewM, setViewM] = useState((initial?.m ?? (maxToday ? 6 : today.getMonth() + 1)) - 1);
  const [mode, setMode] = useState<'days' | 'months' | 'years'>('days');
  const [yearPage, setYearPage] = useState(Math.floor(startYear / 12));
  const [picked, setPicked] = useState<PickedDate | null>(initial);
  const [noYear, setNoYear] = useState(allowNoYear && !!initial && !initial.y);

  const isFuture = (y: number, m: number, d: number) => maxToday && new Date(y, m, d).getTime() > new Date(ty, today.getMonth(), today.getDate()).getTime();

  // build the 6x7 grid of the viewed month
  const cells = useMemo(() => {
    const first = new Date(viewY, viewM, 1).getDay();
    const days = new Date(viewY, viewM + 1, 0).getDate();
    const arr: (number | null)[] = [];
    for (let i = 0; i < first; i++) arr.push(null);
    for (let d = 1; d <= days; d++) arr.push(d);
    while (arr.length % 7 !== 0) arr.push(null);
    return arr;
  }, [viewY, viewM]);

  const stepMonth = (delta: number) => {
    const dt = new Date(viewY, viewM + delta, 1);
    if (maxToday && dt.getTime() > new Date(ty, today.getMonth(), 1).getTime()) return;
    if (dt.getFullYear() < 1900) return;
    setViewY(dt.getFullYear());
    setViewM(dt.getMonth());
  };

  const isSelected = (d: number) => !!picked && picked.d === d && picked.m === viewM + 1 && (noYear || picked.y === viewY);

  const confirm = () => {
    if (!picked) return;
    onSelect(formatDate(noYear ? { d: picked.d, m: picked.m } : { d: picked.d, m: picked.m, y: picked.y ?? viewY }));
    onClose();
  };

  const maxYear = maxToday ? ty : ty + 30;
  const pageStart = yearPage * 12;
  const years = Array.from({ length: 12 }, (_, i) => pageStart + i).filter((y) => y >= 1900 && y <= maxYear);

  return (
    <Sheet visible onClose={onClose} maxHeight={0.92}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <Txt display style={{ fontSize: 18, fontWeight: '600' }}>{title}</Txt>
        <Pressable onPress={onClose} accessibilityLabel="Close" style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: roy(0.05), alignItems: 'center', justifyContent: 'center' }}>
          <X size={15} color={ink(0.5)} />
        </Pressable>
      </View>

      {/* selected date preview */}
      <View style={{ borderRadius: 14, backgroundColor: gld(0.12), paddingHorizontal: 14, paddingVertical: 10, marginBottom: 12 }}>
        <Txt style={{ fontSize: 11, color: ink(0.5) }}>Selected</Txt>
        <Txt style={{ fontSize: 16, fontWeight: '600', color: picked ? C.royalDark : ink(0.3) }}>
          {picked ? `${picked.d} ${MONTHS[picked.m - 1]}${noYear ? '' : ` ${picked.y ?? viewY}`}` : 'Tap a date below'}
        </Txt>
      </View>

      {/* month / year header */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        {mode === 'days' ? (
          <Pressable onPress={() => stepMonth(-1)} hitSlop={8} accessibilityLabel="Previous month" style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: roy(0.05), alignItems: 'center', justifyContent: 'center' }}>
            <ChevronLeft size={18} color={C.royal} />
          </Pressable>
        ) : mode === 'years' ? (
          <Pressable onPress={() => setYearPage((p) => Math.max(Math.floor(1900 / 12), p - 1))} hitSlop={8} accessibilityLabel="Earlier years" style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: roy(0.05), alignItems: 'center', justifyContent: 'center' }}>
            <ChevronLeft size={18} color={C.royal} />
          </Pressable>
        ) : <View style={{ width: 36 }} />}

        <Pressable onPress={() => { if (mode === 'days') { setYearPage(Math.floor(viewY / 12)); setMode('years'); } else setMode('days'); }} style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: gld(0.12) }}>
          <Txt style={{ fontSize: 15, fontWeight: '600', color: C.royalDark }}>
            {mode === 'days' ? `${MONTHS[viewM]} ${viewY}  ▾` : mode === 'years' ? `${years[0]} – ${years[years.length - 1]}` : `${viewY}`}
          </Txt>
        </Pressable>

        {mode === 'days' ? (
          <Pressable onPress={() => stepMonth(1)} hitSlop={8} accessibilityLabel="Next month" style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: roy(0.05), alignItems: 'center', justifyContent: 'center' }}>
            <ChevronRight size={18} color={C.royal} />
          </Pressable>
        ) : mode === 'years' ? (
          <Pressable onPress={() => setYearPage((p) => (( p + 1) * 12 <= maxYear ? p + 1 : p))} hitSlop={8} accessibilityLabel="Later years" style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: roy(0.05), alignItems: 'center', justifyContent: 'center' }}>
            <ChevronRight size={18} color={C.royal} />
          </Pressable>
        ) : <View style={{ width: 36 }} />}
      </View>

      {mode === 'years' && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingVertical: 6 }}>
          {years.map((y) => {
            const on = y === viewY;
            return (
              <Pressable key={y} onPress={() => { setViewY(y); setMode('months'); }} style={{ width: '31%', paddingVertical: 14, borderRadius: 14, alignItems: 'center', backgroundColor: on ? C.gold : roy(0.04) }}>
                <Txt style={{ fontSize: 15, fontWeight: on ? '700' : '500', color: on ? '#fff' : C.royalDark }}>{y}</Txt>
              </Pressable>
            );
          })}
        </View>
      )}

      {mode === 'months' && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingVertical: 6 }}>
          {MONTHS.map((mn, i) => {
            const on = i === viewM;
            const disabled = maxToday && viewY === ty && i > today.getMonth();
            return (
              <Pressable key={mn} disabled={disabled} onPress={() => { setViewM(i); setMode('days'); }} style={{ width: '31%', paddingVertical: 14, borderRadius: 14, alignItems: 'center', backgroundColor: on ? C.gold : roy(0.04), opacity: disabled ? 0.3 : 1 }}>
                <Txt style={{ fontSize: 14, fontWeight: on ? '700' : '500', color: on ? '#fff' : C.royalDark }}>{mn.slice(0, 3)}</Txt>
              </Pressable>
            );
          })}
        </View>
      )}

      {mode === 'days' && (
        <View>
          <View style={{ flexDirection: 'row', marginBottom: 4 }}>
            {WEEKDAYS.map((w, i) => (
              <Txt key={i} style={{ flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '600', color: ink(0.4) }}>{w}</Txt>
            ))}
          </View>
          {Array.from({ length: cells.length / 7 }, (_, r) => (
            <View key={r} style={{ flexDirection: 'row' }}>
              {cells.slice(r * 7, r * 7 + 7).map((d, i) => {
                if (d === null) return <View key={i} style={{ flex: 1, height: 44 }} />;
                const sel = isSelected(d);
                const disabled = isFuture(viewY, viewM, d);
                const isToday = viewY === ty && viewM === today.getMonth() && d === today.getDate();
                return (
                  <Pressable key={i} disabled={disabled} onPress={() => setPicked({ d, m: viewM + 1, y: viewY })} style={{ flex: 1, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                    <View style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: sel ? C.royal : 'transparent', borderWidth: isToday && !sel ? 1 : 0, borderColor: C.gold }}>
                      <Txt style={{ fontSize: 14, fontWeight: sel ? '700' : '400', color: sel ? C.goldLight : disabled ? ink(0.2) : C.royalDark }}>{d}</Txt>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      )}

      {allowNoYear && (
        <Pressable onPress={() => setNoYear((v) => !v)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 }}>
          <View style={{ width: 20, height: 20, borderRadius: 6, borderWidth: 1.5, borderColor: noYear ? C.gold : roy(0.25), backgroundColor: noYear ? C.gold : '#fff', alignItems: 'center', justifyContent: 'center' }}>
            {noYear && <Check size={13} color="#fff" strokeWidth={3} />}
          </View>
          <Txt style={{ fontSize: 13, color: ink(0.65) }}>Don’t include the year</Txt>
        </Pressable>
      )}

      <Button fullWidth style={{ marginTop: 16 }} disabled={!picked} onPress={confirm}>Done</Button>
    </Sheet>
  );
}