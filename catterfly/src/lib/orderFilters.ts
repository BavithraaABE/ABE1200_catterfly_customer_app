// LOCATION: src/lib/orderFilters.ts   (NEW file)
// Search + filter logic for the My Orders screen (kept out of the screen so it is easy to test / reuse).
import type { DesignCategory, Order, OrderStage, OrderType } from '../types';

export const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/** Orders store dates like "14 May 2025". Returns epoch ms, or undefined if the text can't be read. */
export function parseOrderDate(text?: string): number | undefined {
  if (!text) return undefined;
  const m = /(\d{1,2})\s+([A-Za-z]{3})[a-z]*\.?,?\s+(\d{4})/.exec(text.trim());
  if (!m) return undefined;
  const mon = MONTHS.indexOf(m[2].toLowerCase());
  if (mon < 0) return undefined;
  return new Date(Number(m[3]), mon, Number(m[1])).getTime();
}

export type StatusFilter = OrderStage | 'Payment pending';
export type DatePreset = 'any' | '30d' | '3m' | '6m' | 'thisYear' | 'older';

export interface OrderFilters {
  statuses: StatusFilter[];
  date: DatePreset;
  categories: DesignCategory[];
  types: OrderType[];
}

export const EMPTY_FILTERS: OrderFilters = { statuses: [], date: 'any', categories: [], types: [] };

export const STATUS_OPTIONS: StatusFilter[] = ['Payment pending', 'Confirmed', 'Measurement', 'Cutting', 'Stitching', 'Quality Check', 'Ready for Delivery', 'Out for Delivery', 'Delivered'];
export const DATE_OPTIONS: { key: DatePreset; label: string }[] = [
  { key: 'any', label: 'Any time' },
  { key: '30d', label: 'Last 30 days' },
  { key: '3m', label: 'Last 3 months' },
  { key: '6m', label: 'Last 6 months' },
  { key: 'thisYear', label: 'This year' },
  { key: 'older', label: 'Older than 1 year' },
];
export const CATEGORY_OPTIONS: DesignCategory[] = ['Chudi', 'Blouse', 'Kurti', 'Lehenga', 'Bridal'];
export const TYPE_OPTIONS: { key: OrderType; label: string }[] = [
  { key: 'Standard', label: 'Ready design' },
  { key: 'Custom', label: 'Custom design' },
  { key: 'Doorstep', label: 'Doorstep (representative)' },
];

export function orderTypeOf(o: Order): OrderType {
  if (o.source === 'representative') return 'Doorstep';
  return o.isCustom ? 'Custom' : 'Standard';
}
export const orderTypeLabel = (t: OrderType) => TYPE_OPTIONS.find((x) => x.key === t)?.label ?? t;

export const isCurrent = (o: Order) => o.stage !== 'Delivered';

export function activeFilterCount(f: OrderFilters): number {
  return f.statuses.length + (f.date !== 'any' ? 1 : 0) + f.categories.length + f.types.length;
}

function matchesDate(o: Order, preset: DatePreset, now: number): boolean {
  if (preset === 'any') return true;
  const t = parseOrderDate(o.placedOn);
  if (t === undefined) return false;
  const day = 24 * 60 * 60 * 1000;
  const nowD = new Date(now);
  switch (preset) {
    case '30d': return t >= now - 30 * day;
    case '3m': return t >= new Date(nowD.getFullYear(), nowD.getMonth() - 3, nowD.getDate()).getTime();
    case '6m': return t >= new Date(nowD.getFullYear(), nowD.getMonth() - 6, nowD.getDate()).getTime();
    case 'thisYear': return new Date(t).getFullYear() === nowD.getFullYear();
    case 'older': return t < new Date(nowD.getFullYear() - 1, nowD.getMonth(), nowD.getDate()).getTime();
  }
}

export function applyFilters(orders: Order[], f: OrderFilters, now = Date.now()): Order[] {
  return orders.filter((o) => {
    if (f.statuses.length > 0) {
      const hit = f.statuses.some((s) => (s === 'Payment pending' ? o.paymentStatus === 'pending' : o.stage === s));
      if (!hit) return false;
    }
    if (!matchesDate(o, f.date, now)) return false;
    if (f.categories.length > 0 && !f.categories.includes(o.category)) return false;
    if (f.types.length > 0 && !f.types.includes(orderTypeOf(o))) return false;
    return true;
  });
}

/** Free-text search over order id, design name, category, stage, order type, date and amount. */
export function searchOrders(orders: Order[], query: string): Order[] {
  const q = query.trim().toLowerCase().replace(/^#/, '');
  if (!q) return orders;
  return orders.filter((o) =>
    [o.id, o.designName, o.category, o.stage, orderTypeLabel(orderTypeOf(o)), o.placedOn, String(o.amount), o.repName ?? '']
      .join(' ')
      .toLowerCase()
      .includes(q),
  );
}

/** Newest first. Unpaid orders are not floated here — the screen decides that for the Current tab. */
export function sortNewest(orders: Order[]): Order[] {
  return [...orders].sort((a, b) => (parseOrderDate(b.placedOn) ?? 0) - (parseOrderDate(a.placedOn) ?? 0));
}

export function monthKey(o: Order): string {
  const t = parseOrderDate(o.placedOn);
  if (t === undefined) return 'Earlier';
  return new Date(t).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
}

/** "05h 12m 09s" — time left until `expiresAt`, or null once it has passed. */
export function timeLeft(expiresAt: number, now = Date.now()): string | null {
  const ms = expiresAt - now;
  if (ms <= 0) return null;
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return d > 0 ? `${d}d ${pad(h)}h ${pad(m)}m` : `${pad(h)}h ${pad(m)}m ${pad(sec)}s`;
}