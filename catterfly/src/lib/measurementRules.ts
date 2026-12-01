// LOCATION: src/lib/measurementRules.ts   (NEW file)
//
// Validation rules for Self Measurement — every limit lives in DATA, never in screen code, so the Admin Panel can change it.
//
//   * Admin payload (set MEASUREMENT_RULES_URL below, or call setMeasurementRules(json.rules) from wherever the admin config arrives):
//       { "rules": {
//           "fields":    { "blouse": { "shoulderLength": { "min": 2, "usualMin": 4, "usualMax": 7, "max": 10 } } },
//           "relations": { "blouse": [ { "id": "bust-underbust", "a": "bust", "b": "underbust", "minRatio": 1.0, "maxRatio": 1.35 } ] }
//       } }
//     Only send what changed: anything missing falls back to DEFAULT_RULES, and the last config is cached on the device.
//   * ALL values are in INCHES here. The customer can type in inches or centimetres; the screen converts.
//   * min / max         = HARD limits. Outside them the value is refused (cannot be entered / cannot be submitted).
//   * usualMin / usualMax = "unusual" band. Outside it (but inside min/max) the value is accepted but FLAGGED for the customer to verify.
//   * relations         = a / b must stay between minRatio and maxRatio, otherwise both fields are FLAGGED (never changed).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import type { GarmentType } from '../types';

export type Unit = 'in' | 'cm';

export interface FieldRule {
  min: number;
  usualMin: number;
  usualMax: number;
  max: number;
  /** every measurement is mandatory unless the admin sets this to false */
  required?: boolean;
}
export interface RelationRule {
  id: string;
  a: string;
  b: string;
  /** a / b must be >= minRatio */
  minRatio?: number;
  /** a / b must be <= maxRatio */
  maxRatio?: number;
  /** optional custom text. Placeholders: {a} {b} {aValue} {bValue} {unit} */
  message?: string;
}
export interface MeasurementRules {
  fields: Record<GarmentType, Record<string, FieldRule>>;
  relations: Record<GarmentType, RelationRule[]>;
}

/** >>> Put the Admin Panel endpoint here (leave '' until it is ready) <<< */
const MEASUREMENT_RULES_URL = '';
const CACHE_KEY = 'catterfly:measurementRules';

const GARMENTS: GarmentType[] = ['top', 'chudi', 'blouse', 'pant'];
const f = (min: number, usualMin: number, usualMax: number, max: number): FieldRule => ({ min, usualMin, usualMax, max, required: true });
const GENERIC_RULE: FieldRule = f(1, 2, 60, 80);

// Offline fallback ONLY (inches). Change real limits in the Admin Panel, not here.
export const DEFAULT_RULES: MeasurementRules = {
  fields: {
    blouse: {
      bust: f(26, 30, 48, 60), underbust: f(22, 26, 44, 54), waist: f(20, 24, 44, 56),
      frontNeckDepth: f(1, 3, 9, 14), shoulderLength: f(2, 4, 7, 10), sleeveLength: f(1, 3, 24, 32),
      backShoulderWidth: f(9, 12, 17, 22), backNeckDepth: f(0.5, 1.5, 8, 12), blouseBand: f(22, 26, 44, 54),
      upperArm: f(6, 8, 15, 24), armhole: f(11, 14, 21, 28), sleeveOpening: f(5, 7, 14, 22),
    },
    pant: {
      waist: f(20, 24, 44, 56), hip: f(26, 32, 52, 64), thigh: f(12, 16, 30, 40), knee: f(8, 11, 20, 28),
      ankleOpening: f(5, 7, 14, 20), outseamLength: f(24, 32, 44, 52), backWaistWidth: f(8, 12, 22, 30),
      seat: f(26, 32, 52, 64), frontRise: f(5, 7, 13, 18), backRise: f(7, 10, 17, 22),
      inseamLength: f(14, 22, 34, 40), hemWidth: f(3, 5, 11, 16),
    },
    chudi: {
      bust: f(26, 30, 48, 60), upperWaist: f(22, 26, 44, 54), waist: f(20, 24, 44, 56), hip: f(26, 32, 52, 64),
      chudiLengthFront: f(20, 30, 48, 60), sleeveLength: f(1, 3, 24, 32), shoulderWidth: f(9, 12, 17, 22),
      armhole: f(11, 14, 21, 28), upperArm: f(6, 8, 15, 24), chudiLengthBack: f(20, 30, 48, 60), bottomOpening: f(28, 36, 70, 100),
    },
    top: {
      bust: f(26, 30, 48, 60), waist: f(20, 24, 44, 56), hip: f(26, 32, 52, 64), topLengthFront: f(16, 24, 46, 60),
      frontNeckDepth: f(1, 3, 9, 14), sleeveLength: f(1, 3, 24, 32), shoulderWidth: f(9, 12, 17, 22),
      armhole: f(11, 14, 21, 28), upperArm: f(6, 8, 15, 24), backNeckDepth: f(0.5, 1.5, 8, 12), sleeveOpening: f(5, 7, 14, 22),
    },
  },
  relations: {
    blouse: [
      { id: 'bust-underbust', a: 'bust', b: 'underbust', minRatio: 1.0, maxRatio: 1.35 },
      { id: 'bust-waist', a: 'bust', b: 'waist', minRatio: 0.95, maxRatio: 1.7 },
      { id: 'armhole-upperArm', a: 'armhole', b: 'upperArm', minRatio: 1.0, maxRatio: 2.2 },
      { id: 'upperArm-sleeveOpening', a: 'upperArm', b: 'sleeveOpening', minRatio: 0.8, maxRatio: 2.4 },
      { id: 'backShoulder-shoulder', a: 'backShoulderWidth', b: 'shoulderLength', minRatio: 2, maxRatio: 5 },
    ],
    chudi: [
      { id: 'bust-upperWaist', a: 'bust', b: 'upperWaist', minRatio: 1.0, maxRatio: 1.35 },
      { id: 'bust-waist', a: 'bust', b: 'waist', minRatio: 0.95, maxRatio: 1.7 },
      { id: 'hip-waist', a: 'hip', b: 'waist', minRatio: 1.0, maxRatio: 1.7 },
      { id: 'armhole-upperArm', a: 'armhole', b: 'upperArm', minRatio: 1.0, maxRatio: 2.2 },
      { id: 'length-front-back', a: 'chudiLengthFront', b: 'chudiLengthBack', minRatio: 0.85, maxRatio: 1.15 },
    ],
    top: [
      { id: 'bust-waist', a: 'bust', b: 'waist', minRatio: 0.95, maxRatio: 1.7 },
      { id: 'hip-waist', a: 'hip', b: 'waist', minRatio: 1.0, maxRatio: 1.7 },
      { id: 'armhole-upperArm', a: 'armhole', b: 'upperArm', minRatio: 1.0, maxRatio: 2.2 },
      { id: 'upperArm-sleeveOpening', a: 'upperArm', b: 'sleeveOpening', minRatio: 0.8, maxRatio: 2.4 },
    ],
    pant: [
      { id: 'hip-waist', a: 'hip', b: 'waist', minRatio: 0.9, maxRatio: 1.7 },
      { id: 'seat-hip', a: 'seat', b: 'hip', minRatio: 0.85, maxRatio: 1.2 },
      { id: 'thigh-knee', a: 'thigh', b: 'knee', minRatio: 1.0, maxRatio: 2.2 },
      { id: 'knee-ankle', a: 'knee', b: 'ankleOpening', minRatio: 0.9, maxRatio: 2.6 },
      { id: 'outseam-inseam', a: 'outseamLength', b: 'inseamLength', minRatio: 1.1, maxRatio: 1.6 },
      { id: 'backRise-frontRise', a: 'backRise', b: 'frontRise', minRatio: 0.9, maxRatio: 1.7 },
    ],
  },
};

// ---------------------------------------------------------------------------
// Rule store (admin config -> merged over the defaults -> cached on the device)
// ---------------------------------------------------------------------------
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

function mergeRules(base: MeasurementRules, incoming: any): MeasurementRules {
  const out: MeasurementRules = JSON.parse(JSON.stringify(base));
  if (!incoming || typeof incoming !== 'object') return out;
  for (const g of GARMENTS) {
    const inFields = incoming.fields?.[g];
    if (inFields && typeof inFields === 'object') {
      for (const [key, v] of Object.entries(inFields)) {
        const next: FieldRule = { ...(out.fields[g][key] ?? GENERIC_RULE), ...(v as object) };
        if (![next.min, next.usualMin, next.usualMax, next.max].every(num)) continue;
        next.usualMin = Math.max(next.usualMin, next.min); // the unusual band always sits inside the hard limits
        next.usualMax = Math.min(next.usualMax, next.max);
        if (next.min > 0 && next.min < next.max) out.fields[g][key] = next;
      }
    }
    const inRel = incoming.relations?.[g];
    if (Array.isArray(inRel)) {
      out.relations[g] = inRel.filter((r: any) => r && typeof r.a === 'string' && typeof r.b === 'string' && (num(r.minRatio) || num(r.maxRatio)));
    }
  }
  return out;
}

let current: MeasurementRules = DEFAULT_RULES;
let loaded = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

/** Call with the admin `rules` object (also used internally after a fetch). */
export function setMeasurementRules(incoming: unknown) {
  current = mergeRules(DEFAULT_RULES, incoming);
  AsyncStorage.setItem(CACHE_KEY, JSON.stringify(incoming)).catch(() => {});
  notify();
}

export async function loadMeasurementRules() {
  if (loaded) return;
  loaded = true;
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY);
    if (raw) {
      current = mergeRules(DEFAULT_RULES, JSON.parse(raw));
      notify();
    }
  } catch {
    // keep the defaults
  }
  if (!MEASUREMENT_RULES_URL) return;
  try {
    const res = await fetch(MEASUREMENT_RULES_URL);
    const json = await res.json();
    if (json?.rules) setMeasurementRules(json.rules);
  } catch {
    // offline / admin unreachable — keep the cached or default rules
  }
}

export function useMeasurementRules(): MeasurementRules {
  const [rules, setRules] = useState(current);
  useEffect(() => {
    const l = () => setRules(current);
    listeners.add(l);
    void loadMeasurementRules();
    l();
    return () => { listeners.delete(l); };
  }, []);
  return rules;
}

export const ruleFor = (rules: MeasurementRules, garment: GarmentType, key: string): FieldRule => rules.fields[garment]?.[key] ?? GENERIC_RULE;

// ---------------------------------------------------------------------------
// Units — values are stored in inches (2 decimals); the screen shows inches or cm with 0.1 precision
// ---------------------------------------------------------------------------
const EPS = 1e-6;
export const IN_TO_CM = 2.54;
export const toInches = (v: number, u: Unit) => (u === 'in' ? v : v / IN_TO_CM);
export const fromInches = (i: number, u: Unit) => (u === 'in' ? i : i * IN_TO_CM);
const round = (n: number, d: number) => { const p = 10 ** d; return Math.round((n + Number.EPSILON) * p) / p; };
/** what gets stored: inches, 2 decimals (0.01 in ≈ 0.25 mm), so a cm entry converts back without visible loss */
export const storeInches = (v: number, u: Unit) => round(toInches(v, u), 2);
/** what gets shown: the chosen unit, 0.1 precision */
export const showValue = (inches: number, u: Unit) => round(fromInches(inches, u), 1);
export const fmt = (n: number) => String(round(n, 1));
/** limits expressed in the entry unit, rounded INWARD to 0.1 so anything inside them converts to something inside the hard limits */
export function limitsFor(rule: FieldRule, u: Unit) {
  const k = u === 'in' ? 1 : IN_TO_CM;
  return { min: Math.ceil(rule.min * k * 10 - EPS) / 10, max: Math.floor(rule.max * k * 10 + EPS) / 10 };
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------
export type FieldCode = 'empty' | 'invalid' | 'below_min' | 'above_max' | 'unusual_low' | 'unusual_high' | 'ok';
export interface FieldStatus {
  code: FieldCode;
  level: 'empty' | 'error' | 'warning' | 'ok';
  message?: string;
}

/** Check ONE measurement (value in inches). */
export function checkField(rule: FieldRule, inches: number | undefined, unit: Unit, label: string): FieldStatus {
  if (inches === undefined) return { code: 'empty', level: 'empty', message: `Please enter your ${label}.` };
  if (!Number.isFinite(inches) || inches <= 0) return { code: 'invalid', level: 'error', message: `Enter a valid ${label}.` };
  const lim = limitsFor(rule, unit);
  if (inches < rule.min - EPS) return { code: 'below_min', level: 'error', message: `${label} cannot be less than ${fmt(lim.min)} ${unit}. Please re-measure.` };
  if (inches > rule.max + EPS) return { code: 'above_max', level: 'error', message: `${label} cannot be more than ${fmt(lim.max)} ${unit}. Please re-measure.` };
  const typical = `${fmt(showValue(rule.usualMin, unit))}–${fmt(showValue(rule.usualMax, unit))} ${unit}`;
  if (inches < rule.usualMin - EPS) return { code: 'unusual_low', level: 'warning', message: `This ${label} looks unusually small (typical ${typical}). Please re-measure — if it is correct, confirm it on the review screen.` };
  if (inches > rule.usualMax + EPS) return { code: 'unusual_high', level: 'warning', message: `This ${label} looks unusually large (typical ${typical}). Please re-measure — if it is correct, confirm it on the review screen.` };
  return { code: 'ok', level: 'ok' };
}

/** Consistency checks between related measurements. Returns warnings keyed by measurement key (both sides get the warning). */
export function checkRelations(
  garment: GarmentType,
  values: Record<string, number | undefined>,
  rules: MeasurementRules,
  unit: Unit,
  labelOf: (key: string) => string,
): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const r of rules.relations[garment] ?? []) {
    const a = values[r.a];
    const b = values[r.b];
    if (!a || !b || a <= 0 || b <= 0) continue;
    const ratio = a / b;
    const low = r.minRatio !== undefined && ratio < r.minRatio - EPS;
    const high = r.maxRatio !== undefined && ratio > r.maxRatio + EPS;
    if (!low && !high) continue;
    const A = labelOf(r.a);
    const B = labelOf(r.b);
    const aV = fmt(showValue(a, unit));
    const bV = fmt(showValue(b, unit));
    const usual =
      r.minRatio !== undefined && r.maxRatio !== undefined ? `${A} is usually ${r.minRatio}–${r.maxRatio}× ${B}`
      : r.minRatio !== undefined ? `${A} is usually at least ${r.minRatio}× ${B}`
      : `${A} is usually at most ${r.maxRatio}× ${B}`;
    const msg = r.message
      ? r.message.replace(/\{aValue\}/g, aV).replace(/\{bValue\}/g, bV).replace(/\{unit\}/g, unit).replace(/\{a\}/g, A).replace(/\{b\}/g, B)
      : `${A} (${aV} ${unit}) and ${B} (${bV} ${unit}) look inconsistent — ${usual}. Please re-check both.`;
    (out[r.a] ??= []).push(msg);
    (out[r.b] ??= []).push(msg);
  }
  return out;
}

export interface ValidationResult {
  statuses: Record<string, FieldStatus>;
  /** unusual-value + inconsistency warnings per key (these need the customer's verification) */
  warnings: Record<string, string[]>;
  missing: string[];
  errors: string[];
  /** every mandatory measurement present and inside the hard limits (warnings are handled separately: they need verification) */
  canSubmit: boolean;
}

export function validateAll(
  garment: GarmentType,
  fields: { key: string; shortLabel: string }[],
  values: Record<string, number | undefined>,
  rules: MeasurementRules,
  unit: Unit,
): ValidationResult {
  const labelOf = (k: string) => fields.find((x) => x.key === k)?.shortLabel ?? k;
  const statuses: Record<string, FieldStatus> = {};
  const missing: string[] = [];
  const errors: string[] = [];
  for (const fd of fields) {
    const rule = ruleFor(rules, garment, fd.key);
    const st = checkField(rule, values[fd.key], unit, fd.shortLabel);
    statuses[fd.key] = st;
    if (st.level === 'empty') { if (rule.required !== false) missing.push(fd.key); }
    else if (st.level === 'error') errors.push(fd.key);
  }
  const rel = checkRelations(garment, values, rules, unit, labelOf);
  const warnings: Record<string, string[]> = {};
  for (const fd of fields) {
    const list = [...(statuses[fd.key].level === 'warning' && statuses[fd.key].message ? [statuses[fd.key].message as string] : []), ...(statuses[fd.key].level === 'error' ? [] : rel[fd.key] ?? [])];
    if (list.length) warnings[fd.key] = list;
  }
  return { statuses, warnings, missing, errors, canSubmit: missing.length === 0 && errors.length === 0 };
}