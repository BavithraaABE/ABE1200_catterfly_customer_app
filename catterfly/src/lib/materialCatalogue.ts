// LOCATION: src/lib/materialCatalogue.ts   (NEW file)
// Single place that knows what a "material" is and where the live list comes from.
// The Admin app owns the Material Catalogue + inventory. The customer app (and the Representative app,
// which should import this same file) only READS it — nothing is hard-coded on the customer side.
import { colorById } from '../data/colors';
import { fabricCatalogue, type CustomOption } from '../data/customize';
import type { Design } from '../types';

export type Availability = 'in_stock' | 'low_stock' | 'out_of_stock';

export interface Material {
  id: string;
  /** Material name shown to the customer, e.g. "Banarasi Silk – Maroon". */
  name: string;
  /** Shared by every colour of one fabric; matches `fabricIds` on blouse work types / `recommendedFabricIds` on designs. */
  fabricId: string;
  /** Fabric type, e.g. "Banarasi Silk". */
  fabricType: string;
  /** Colour swatch ids (data/colors.ts). Normally one; may be several for a multi-colour material. */
  colourIds: string[];
  price: number;
  priceUnit: string;
  /** Stock on hand. <= 0 => Out of Stock automatically. */
  quantity: number;
  /** At or below this (but > 0) => "Few left". */
  lowStockAt: number;
  /** Catalogue image filename (bundled) or an https URL (Admin-uploaded). */
  image: string;
  description?: string;
  // ---- Optional catalogue attributes (power Shop Materials search / filters / sorting). All optional: when the Admin
  //      table has no such column the app falls back to sensible defaults (see lib/materialSearch.ts). ----
  /** Strike-through price. When it is higher than `price` the material counts as "on offer" and the % off is worked out. */
  mrp?: number;
  /** Design / print type, e.g. "Plain", "Printed", "Woven", "Embroidered". Defaults to "Plain" when missing. */
  printType?: string;
  /** Fabric category, e.g. "Silk", "Cotton & Natural". Derived from `fabricId` when missing. */
  fabricCategory?: string;
  /** When the material was added (ms since epoch) — drives "New Arrivals". */
  createdAt?: number;
  /** Units sold — drives "Best Selling". */
  soldCount?: number;
  // ---- Optional product-page details (Material Details screen). All optional — a row is simply hidden when it is empty. ----
  /** Extra photos (bundled filenames or https URLs). `image` is always the first one shown. */
  images?: string[];
  /** Border details, e.g. "Zari temple border, 2 inch". */
  border?: string;
  /** Top / bottom / dupatta details of the unstitched set, e.g. "2.5 m · printed". */
  top?: string;
  bottom?: string;
  dupatta?: string;
  /** Pack size / dimensions, e.g. "Top 2.5 m · Bottom 2.5 m · Dupatta 2.25 m · Width 44 in". */
  dimensions?: string;
}

// ---------------------------------------------------------------------------
// Where the data comes from
// ---------------------------------------------------------------------------
// Set these in .env (Expo reads EXPO_PUBLIC_*). Until both are set the app runs in DEV mode on the
// bundled sample list below (everything "In Stock") and logs a warning.
const BASE_URL = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').replace(/\/$/, '');
const ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';
const TABLE = process.env.EXPO_PUBLIC_MATERIALS_TABLE ?? 'materials';

export const IS_LIVE_CATALOGUE = !!(BASE_URL && ANON_KEY);

/** How long a successfully fetched list may be used when the network is down. After this nothing is shown. */
export const MAX_STALE_MS = 10 * 60 * 1000;
/** How often the list is re-fetched while the app is open. */
export const REFRESH_EVERY_MS = 60 * 1000;

/**
 * Map ONE row of the admin `materials` table to a Material.
 * >>> If your column names differ, change them here — it is the only place. <<<
 * Expected columns: id, name, fabric_id, fabric_type, colour_ids (text[]), price, price_unit,
 *                   quantity, low_stock_threshold, image, description, is_active
 * Optional columns (search / filter / sort): mrp, print_type, fabric_category, created_at, sold_count
 * Optional columns (Material Details page): images (text[]), border_details, top_details, bottom_details, dupatta_details, dimensions
 */
export function mapRow(r: Record<string, any>): Material | null {
  if (!r || r.id == null || r.name == null) return null;
  const colour = r.colour_ids ?? r.colour_id ?? r.colour ?? [];
  return {
    id: String(r.id),
    name: String(r.name),
    fabricId: String(r.fabric_id ?? r.fabric_type ?? r.name).toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    fabricType: String(r.fabric_type ?? r.name),
    colourIds: (Array.isArray(colour) ? colour : [colour]).filter(Boolean).map(String),
    price: Number(r.price ?? 0),
    priceUnit: String(r.price_unit ?? 'per metre'),
    quantity: Number(r.quantity ?? 0),
    lowStockAt: Number(r.low_stock_threshold ?? 5),
    image: String(r.image ?? ''),
    description: r.description ? String(r.description) : undefined,
    mrp: Number(r.mrp) > 0 ? Number(r.mrp) : undefined,
    printType: r.print_type ? String(r.print_type) : undefined,
    fabricCategory: r.fabric_category ? String(r.fabric_category) : undefined,
    createdAt: r.created_at && Number.isFinite(Date.parse(String(r.created_at))) ? Date.parse(String(r.created_at)) : undefined,
    soldCount: r.sold_count != null && Number.isFinite(Number(r.sold_count)) ? Number(r.sold_count) : undefined,
    images: Array.isArray(r.images) ? r.images.filter(Boolean).map(String) : undefined,
    border: r.border_details ? String(r.border_details) : undefined,
    top: r.top_details ? String(r.top_details) : undefined,
    bottom: r.bottom_details ? String(r.bottom_details) : undefined,
    dupatta: r.dupatta_details ? String(r.dupatta_details) : undefined,
    dimensions: r.dimensions ? String(r.dimensions) : undefined,
  };
}

export async function fetchMaterials(): Promise<Material[]> {
  if (!IS_LIVE_CATALOGUE) return SAMPLE_MATERIALS;
  const res = await fetch(`${BASE_URL}/rest/v1/${TABLE}?select=*&is_active=eq.true&order=name.asc`, {
    headers: { apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}`, 'Cache-Control': 'no-cache' },
  });
  if (!res.ok) throw new Error(`Material catalogue HTTP ${res.status}`);
  const rows = (await res.json()) as Record<string, any>[];
  return rows.map(mapRow).filter((m): m is Material => !!m);
}

// ---------------------------------------------------------------------------
// Availability — derived ONLY from the live quantity
// ---------------------------------------------------------------------------
export function availabilityOf(m: Material): Availability {
  if (m.quantity <= 0) return 'out_of_stock';
  if (m.quantity <= m.lowStockAt) return 'low_stock';
  return 'in_stock';
}
export const isSelectable = (m: Material) => m.quantity > 0;

export function colourLabel(m: Material): string {
  return m.colourIds.map((id) => colorById(id)?.name ?? id).join(', ');
}

/** Material -> the option shape the customise screens already render. */
export function materialToOption(m: Material): CustomOption {
  const availability = availabilityOf(m);
  return {
    id: m.id,
    materialId: m.id,
    fabricId: m.fabricId,
    fabricType: m.fabricType,
    name: m.name,
    image: m.image,
    description: m.description,
    colorIds: m.colourIds,
    colourLabel: colourLabel(m),
    price: m.price,
    priceUnit: m.priceUnit,
    availability,
    unavailable: availability === 'out_of_stock',
  };
}

/**
 * A material bought on its own ("BUY MATERIAL") travels through the existing cart / checkout as a Chudi-material Design,
 * so Cart, Checkout, order summary and the live stock re-check (`materialId`) work with no changes.
 * `isMaterialPurchase` lets screens send the customer back to the Material Details page instead of a design page.
 */
export function materialToDesign(m: Material): Design {
  return {
    id: `material-${m.id}`,
    name: m.name,
    category: 'Chudi',
    price: m.price,
    mrp: m.mrp && m.mrp > m.price ? m.mrp : undefined,
    tags: [m.fabricType, 'Material'],
    gradient: 'from-ivory to-blush-light',
    images: { full: m.image },
    fabricType: m.fabricType,
    colorIds: m.colourIds,
    materialId: m.id,
    designCode: m.id,
    suitableGarment: 'Chudi / Salwar Material',
    recommendedFabricIds: [m.fabricId],
    isMaterialPurchase: true,
  };
}

// ---------------------------------------------------------------------------
// DEV-ONLY sample list (used when EXPO_PUBLIC_SUPABASE_* are not set). Prices are placeholders.
// ---------------------------------------------------------------------------
const SAMPLE_PRICE: Record<string, number> = {
  'banarasi-silk': 1800, brocade: 1400, chanderi: 600, cotton: 250, crepe: 450, georgette: 500, 'heavy-silk': 1500,
  'jamdani-silk': 2200, 'kanjeevaram-silk': 2600, khadi: 350, linen: 500, 'matte-silk': 900, organza: 700, 'poly-crepe': 200,
  'raw-silk': 1100, 'satin-silk': 800, 'sheer-net': 300, 'smooth-plain-silk': 850, velvet: 1200,
};
// Sample strike-through prices / print types / sales so the filters and sorts have something to work with in DEV.
const SAMPLE_MRP: Record<string, number> = { 'banarasi-silk': 2200, cotton: 320, georgette: 650, velvet: 1500, linen: 620, 'raw-silk': 1300, organza: 880 };
const SAMPLE_PRINT: Record<string, string> = { brocade: 'Woven', 'banarasi-silk': 'Woven', 'jamdani-silk': 'Woven', 'kanjeevaram-silk': 'Woven', chanderi: 'Woven', cotton: 'Printed', georgette: 'Printed', crepe: 'Printed', 'poly-crepe': 'Printed', 'sheer-net': 'Embroidered', organza: 'Embroidered' };
const SAMPLE_BORDER: Record<string, string> = { 'banarasi-silk': 'Woven zari border, 3 inch', 'kanjeevaram-silk': 'Temple border, 4 inch', brocade: 'Self-woven border', chanderi: 'Thin zari border', 'jamdani-silk': 'Woven motif border' };
const SAMPLE_DUPATTA: Record<string, string> = { 'sheer-net': '2.25 m · net with lace edge', organza: '2.25 m · organza', chanderi: '2.25 m · chanderi' };
const SAMPLE_NOW = Date.now();
const SAMPLE_MATERIALS: Material[] = fabricCatalogue.map((f, i) => ({
  id: f.id,
  name: f.name,
  fabricId: f.id,
  fabricType: f.name,
  colourIds: f.colorIds ?? [],
  price: SAMPLE_PRICE[f.id] ?? 500,
  priceUnit: 'per metre',
  quantity: 999,
  lowStockAt: 5,
  image: f.image,
  description: f.description,
  mrp: SAMPLE_MRP[f.id],
  printType: SAMPLE_PRINT[f.id] ?? 'Plain',
  images: [f.image],
  border: SAMPLE_BORDER[f.id],
  top: '2.5 m', bottom: '2.5 m', dupatta: SAMPLE_DUPATTA[f.id],
  dimensions: 'Top 2.5 m · Bottom 2.5 m · Dupatta 2.25 m · Width 44 in',
  createdAt: SAMPLE_NOW - ((i * 7) % 19) * 86400000,
  soldCount: ((i * 37) % 23) * 10 + 5,
}));