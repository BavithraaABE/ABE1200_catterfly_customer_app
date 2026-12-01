// LOCATION: src/lib/tailoringCapacity.ts   (NEW file)
// Tailoring capacity + delivery timeline. This is SEPARATE from material stock (lib/materialCatalogue.ts):
//   * material stock  -> can the fabric be bought?            (a material can be in stock while tailoring is full)
//   * tailoring state -> can CATTERFLY take on stitching now?  (Shop & Stitch only)
// The Admin app owns every value here (capacity, delivery timeline, notes, pause / resume). The customer app only READS it.
//
// Admin table  `tailoring_capacity`  (one row per garment category; use category = 'all' as the default row):
//   category            text   'chudi' | 'kurti' | 'blouse' | 'all'
//   status              text   'open' | 'paused'   (paused = Admin switched stitching off, e.g. festival rush / holidays)
//   slots_total         int    stitching slots Admin allows in the current window
//   slots_booked        int    slots already taken      (slots_total - slots_booked <= 0  => FULL automatically)
//   low_slots_at        int    optional, "Few slots left" at or below this (default 5)
//   delivery_days_min   int    stitched-order delivery timeline shown to the customer
//   delivery_days_max   int
//   note                text   optional message from Admin shown to the customer
//   note_ta             text   optional Tamil message
//   resume_on           text   optional ISO date — when stitching is expected to reopen
//   is_active           bool   optional
// Env: EXPO_PUBLIC_SUPABASE_URL / _ANON_KEY (same as the catalogue) and optional EXPO_PUBLIC_TAILORING_TABLE.
const BASE_URL = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').replace(/\/$/, '');
const ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';
const TABLE = process.env.EXPO_PUBLIC_TAILORING_TABLE ?? 'tailoring_capacity';
export const IS_LIVE_TAILORING = !!(BASE_URL && ANON_KEY);

/** Same freshness rules as the material catalogue: never trust an old answer about capacity. */
export const TAILORING_MAX_STALE_MS = 10 * 60 * 1000;
export const TAILORING_REFRESH_EVERY_MS = 60 * 1000;

export type TailoringState = 'open' | 'limited' | 'full' | 'paused' | 'unknown';

export interface TailoringRow {
  category: string;
  status: 'open' | 'paused';
  slotsTotal: number;
  slotsBooked: number;
  lowSlotsAt: number;
  deliveryMin?: number;
  deliveryMax?: number;
  note?: string;
  noteTa?: string;
  resumeOn?: string;
}

/** What screens read. `canStitch` is the ONLY flag a screen needs to decide whether Shop & Stitch may continue. */
export interface TailoringInfo {
  category: string;
  state: TailoringState;
  canStitch: boolean;
  slotsLeft?: number;
  deliveryMin?: number;
  deliveryMax?: number;
  note?: string;
  noteTa?: string;
  resumeOn?: string;
}

const num = (v: unknown): number | undefined => (v != null && v !== '' && Number.isFinite(Number(v)) ? Number(v) : undefined);

/** Map ONE admin row. If your column names differ, change them here — it is the only place. */
export function mapTailoringRow(r: Record<string, any>): TailoringRow | null {
  if (!r || r.is_active === false) return null;
  return {
    category: String(r.category ?? 'all').toLowerCase(),
    status: String(r.status ?? 'open').toLowerCase() === 'paused' ? 'paused' : 'open',
    slotsTotal: num(r.slots_total) ?? 0,
    slotsBooked: num(r.slots_booked) ?? 0,
    lowSlotsAt: num(r.low_slots_at) ?? 5,
    deliveryMin: num(r.delivery_days_min),
    deliveryMax: num(r.delivery_days_max),
    note: r.note ? String(r.note) : undefined,
    noteTa: r.note_ta ? String(r.note_ta) : undefined,
    resumeOn: r.resume_on ? String(r.resume_on) : undefined,
  };
}

export async function fetchTailoringRows(): Promise<TailoringRow[]> {
  if (!IS_LIVE_TAILORING) return DEV_ROWS;
  const res = await fetch(`${BASE_URL}/rest/v1/${TABLE}?select=*`, {
    headers: { apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}`, 'Cache-Control': 'no-cache' },
  });
  if (!res.ok) throw new Error(`Tailoring capacity HTTP ${res.status}`);
  const rows = (await res.json()) as Record<string, any>[];
  return rows.map(mapTailoringRow).filter((r): r is TailoringRow => !!r);
}

/** Pick the category row, else the 'all' row, and work out the state. No row at all => 'unknown' (Admin has not set capacity). */
export function resolveTailoring(rows: TailoringRow[], category: string): TailoringInfo {
  const key = category.toLowerCase();
  const row = rows.find((r) => r.category === key) ?? rows.find((r) => r.category === 'all');
  if (!row) return { category: key, state: 'unknown', canStitch: false };
  const slotsLeft = Math.max(0, row.slotsTotal - row.slotsBooked);
  const state: TailoringState = row.status === 'paused' ? 'paused' : slotsLeft <= 0 ? 'full' : slotsLeft <= row.lowSlotsAt ? 'limited' : 'open';
  return {
    category: key, state, canStitch: state === 'open' || state === 'limited', slotsLeft,
    deliveryMin: row.deliveryMin, deliveryMax: row.deliveryMax, note: row.note, noteTa: row.noteTa, resumeOn: row.resumeOn,
  };
}

/** "Delivery in 10–14 days" / "Delivery in about 10 days" (empty when Admin set no timeline). */
export function deliveryLabel(i: TailoringInfo, ta = false): string {
  const { deliveryMin: a, deliveryMax: b } = i;
  if (a == null && b == null) return '';
  const lo = a ?? b!;
  const hi = b ?? a!;
  const span = lo === hi ? `${lo}` : `${lo}–${hi}`;
  return ta ? `டெலிவரி சுமார் ${span} நாட்களில்` : lo === hi ? `Delivery in about ${span} days` : `Delivery in ${span} days`;
}

const DEV_ROWS: TailoringRow[] = [{ category: 'all', status: 'open', slotsTotal: 40, slotsBooked: 10, lowSlotsAt: 5, deliveryMin: 10, deliveryMax: 14 }];