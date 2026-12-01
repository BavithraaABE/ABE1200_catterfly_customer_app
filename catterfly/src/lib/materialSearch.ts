// LOCATION: src/lib/materialSearch.ts   (NEW file)
// Search, filters and sorting for the Shop Materials screen (pages/Materials.tsx). Pure functions — no React.
//
//  SEARCH  : product name · Material ID · fabric type · colour · design / print type  (every word typed must match)
//  FILTERS : fabric category · colour · price range · design / print type · availability · offers & discounts
//  SORTS   : Recommended · New Arrivals · Price Low→High · Price High→Low · Best Selling · Latest Offers
import { baseIdForColour, colorById } from '../data/colors';
import { availabilityOf, colourLabel, type Availability, type Material } from './materialCatalogue';

/* ------------------------------------------------------------------ */
/* Derived attributes                                                  */
/* ------------------------------------------------------------------ */
const CATEGORY_OF_FABRIC: Record<string, string> = {
  'banarasi-silk': 'Silk', 'heavy-silk': 'Silk', 'jamdani-silk': 'Silk', 'kanjeevaram-silk': 'Silk', 'matte-silk': 'Silk',
  'raw-silk': 'Silk', 'satin-silk': 'Silk', 'smooth-plain-silk': 'Silk',
  cotton: 'Cotton & Natural', khadi: 'Cotton & Natural', linen: 'Cotton & Natural', chanderi: 'Cotton & Natural',
  georgette: 'Georgette & Crepe', crepe: 'Georgette & Crepe', 'poly-crepe': 'Georgette & Crepe',
  organza: 'Sheer & Net', 'sheer-net': 'Sheer & Net',
  brocade: 'Festive & Heavy', velvet: 'Festive & Heavy',
};
/** Fabric category — taken from the Admin column when present, otherwise worked out from the fabric id. */
export const fabricCategoryOf = (m: Material): string => m.fabricCategory || CATEGORY_OF_FABRIC[m.fabricId] || 'Other';
export const printTypeOf = (m: Material): string => m.printType || 'Plain';
/** % off MRP (0 when the material has no strike-through price). */
export const discountPct = (m: Material): number => (m.mrp && m.mrp > m.price ? Math.round(((m.mrp - m.price) / m.mrp) * 100) : 0);
export const hasOffer = (m: Material): boolean => discountPct(m) > 0;

export const AVAILABILITY_OPTIONS: { id: Availability; label: string }[] = [
  { id: 'in_stock', label: 'In stock' },
  { id: 'low_stock', label: 'Few left' },
  { id: 'out_of_stock', label: 'Out of stock' },
];

/** Price ranges (₹ per metre) shown in the filter sheet. `max: null` = no upper limit. Edit freely. */
export const MATERIAL_PRICE_BANDS = [
  { id: 'under-500', label: 'Under ₹500', min: 0, max: 500 },
  { id: '500-1000', label: '₹500 – ₹1,000', min: 500, max: 1000 },
  { id: '1000-2000', label: '₹1,000 – ₹2,000', min: 1000, max: 2000 },
  { id: 'above-2000', label: 'Above ₹2,000', min: 2000, max: null as number | null },
] as const;

/* ------------------------------------------------------------------ */
/* Search                                                              */
/* ------------------------------------------------------------------ */
export function matchesMaterialQuery(m: Material, q: string): boolean {
  const tokens = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!tokens.length) return true;
  const hay = [m.name, m.id, m.fabricType, fabricCategoryOf(m), colourLabel(m), printTypeOf(m), ...m.colourIds.map((id) => colorById(id)?.name)]
    .filter((x): x is string => !!x)
    .map((x) => x.toLowerCase());
  return tokens.every((t) => hay.some((h) => h.includes(t)));
}

/* ------------------------------------------------------------------ */
/* Filters                                                             */
/* ------------------------------------------------------------------ */
export interface MaterialFilters {
  fabricCategory: string[];
  colour: string[]; // base swatch ids OR '#rrggbb' from the palette / custom picker
  price: string[]; // MATERIAL_PRICE_BANDS ids
  print: string[];
  availability: Availability[];
  offersOnly: boolean;
}
export type MaterialListFilterKey = 'fabricCategory' | 'colour' | 'price' | 'print' | 'availability';
export const EMPTY_MATERIAL_FILTERS: MaterialFilters = { fabricCategory: [], colour: [], price: [], print: [], availability: [], offersOnly: false };

export const countMaterialFilters = (f: MaterialFilters): number =>
  f.fabricCategory.length + f.colour.length + f.price.length + f.print.length + f.availability.length + (f.offersOnly ? 1 : 0);

/** Filter values that actually exist in the live catalogue (so the sheet never offers an empty choice). */
export interface MaterialFacets {
  fabricCategory: string[];
  print: string[];
  colour: string[];
  hasOffers: boolean;
}
const uniqSorted = (xs: string[]) => Array.from(new Set(xs)).sort((a, b) => a.localeCompare(b));
export function materialFacets(list: Material[]): MaterialFacets {
  return {
    fabricCategory: uniqSorted(list.map(fabricCategoryOf)),
    print: uniqSorted(list.map(printTypeOf)),
    colour: uniqSorted(list.flatMap((m) => m.colourIds)),
    hasOffers: list.some(hasOffer),
  };
}

export function filterMaterials(list: Material[], query: string, f: MaterialFilters): Material[] {
  const bands = MATERIAL_PRICE_BANDS.filter((b) => f.price.includes(b.id));
  const wantedColours = Array.from(new Set(f.colour.map(baseIdForColour)));
  return list.filter((m) => {
    if (!matchesMaterialQuery(m, query)) return false;
    if (f.fabricCategory.length && !f.fabricCategory.includes(fabricCategoryOf(m))) return false;
    if (wantedColours.length && !m.colourIds.some((c) => wantedColours.includes(c))) return false;
    if (bands.length && !bands.some((b) => m.price >= b.min && (b.max === null || m.price < b.max))) return false;
    if (f.print.length && !f.print.includes(printTypeOf(m))) return false;
    if (f.availability.length && !f.availability.includes(availabilityOf(m))) return false;
    if (f.offersOnly && !hasOffer(m)) return false;
    return true;
  });
}

/* ------------------------------------------------------------------ */
/* Sorting                                                             */
/* ------------------------------------------------------------------ */
export type MaterialSortKey = 'recommended' | 'newest' | 'priceLow' | 'priceHigh' | 'bestSelling' | 'offers';
export const MATERIAL_SORTS: { key: MaterialSortKey; label: string }[] = [
  { key: 'recommended', label: 'Recommended' },
  { key: 'newest', label: 'New Arrivals' },
  { key: 'priceLow', label: 'Price: Low to High' },
  { key: 'priceHigh', label: 'Price: High to Low' },
  { key: 'bestSelling', label: 'Best Selling' },
  { key: 'offers', label: 'Latest Offers' },
];

export function sortMaterials(list: Material[], key: MaterialSortKey): Material[] {
  // decorate with the original position so every sort is stable and ties keep the catalogue order
  const rows = list.map((m, i) => ({ m, i }));
  const created = (m: Material) => m.createdAt ?? 0;
  const by: Record<MaterialSortKey, (a: { m: Material; i: number }, b: { m: Material; i: number }) => number> = {
    // in-stock first, then best-selling / offers as a gentle nudge, then catalogue order
    recommended: (a, b) =>
      Number(a.m.quantity <= 0) - Number(b.m.quantity <= 0) || (b.m.soldCount ?? 0) - (a.m.soldCount ?? 0) || discountPct(b.m) - discountPct(a.m),
    newest: (a, b) => created(b.m) - created(a.m),
    priceLow: (a, b) => a.m.price - b.m.price,
    priceHigh: (a, b) => b.m.price - a.m.price,
    bestSelling: (a, b) => (b.m.soldCount ?? 0) - (a.m.soldCount ?? 0),
    offers: (a, b) => discountPct(b.m) - discountPct(a.m) || created(b.m) - created(a.m),
  };
  return rows.sort((a, b) => by[key](a, b) || a.i - b.i).map((r) => r.m);
}