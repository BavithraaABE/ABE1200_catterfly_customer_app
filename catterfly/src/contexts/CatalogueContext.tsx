// LOCATION: src/contexts/CatalogueContext.tsx   (REPLACE the existing file)
// CHANGE: search now also matches a design's fabricType (Cotton / Cotton Silk / Linen).
// CHANGE: search also matches colour names; new "Offers & discounts" filter (designs whose price is below their MRP).
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { designs as seedDesigns } from '../data/designs';
import { fabricCatalogue } from '../data/customize';
import { baseIdForColour, colorById } from '../data/colors';
import type { Design, DesignCategory } from '../types';

/** Price bands shown in the filter sheet. Add/edit freely. `max: null` = no upper limit. */
export const PRICE_BANDS = [
  { id: 'under-2000', label: 'Under ₹2,000', min: 0, max: 2000 },
  { id: '2000-5000', label: '₹2,000 – ₹5,000', min: 2000, max: 5000 },
  { id: '5000-10000', label: '₹5,000 – ₹10,000', min: 5000, max: 10000 },
  { id: 'above-10000', label: 'Above ₹10,000', min: 10000, max: null as number | null },
] as const;

export interface DesignFilters {
  neck: string[];
  sleeve: string[];
  occasion: string[];
  fabric: string[]; // fabric ids
  colour: string[]; // base swatch ids OR '#rrggbb' picked from the palette / custom picker
  style: string[];
  price: string[]; // PRICE_BANDS ids
  trendingOnly: boolean;
  bridalOnly: boolean;
  offersOnly: boolean;
}
export type ListFilterKey = 'neck' | 'sleeve' | 'occasion' | 'fabric' | 'colour' | 'style' | 'price';

export const EMPTY_FILTERS: DesignFilters = { neck: [], sleeve: [], occasion: [], fabric: [], colour: [], style: [], price: [], trendingOnly: false, bridalOnly: false, offersOnly: false };

/** Filter values that actually exist in the catalogue — grows automatically as designs are added. */
export interface Facets {
  neck: string[];
  sleeve: string[];
  occasion: string[];
  fabric: { id: string; name: string }[];
  colour: string[];
  style: string[];
}

type Category = DesignCategory | 'For You' | 'All';

interface CatalogueState {
  designs: Design[];
  filtered: Design[];
  trending: Design[];
  query: string;
  setQuery: (q: string) => void;
  activeCategory: Category;
  setActiveCategory: (c: Category) => void;
  filters: DesignFilters;
  facets: Facets;
  toggleFilter: (key: ListFilterKey, value: string) => void;
  setFlag: (key: 'trendingOnly' | 'bridalOnly' | 'offersOnly', value: boolean) => void;
  clearFilters: () => void;
  /** Number of active filters (not counting the category tab or search text). */
  activeFilterCount: number;
}

const CatalogueContext = createContext<CatalogueState | undefined>(undefined);

const uniq = (xs: (string | undefined)[]) => Array.from(new Set(xs.filter((x): x is string => !!x))).sort((a, b) => a.localeCompare(b));
const hasAny = (have: string[] | undefined, want: string[]) => want.length === 0 || (have ?? []).some((h) => want.includes(h));
const isOnOffer = (d: Design) => !!d.mrp && d.mrp > d.price;
const isBridal = (d: Design) => d.category === 'Bridal' || (d.occasions ?? []).includes('Bridal');

function matchesQuery(d: Design, q: string) {
  const needle = q.trim().toLowerCase();
  if (!needle) return true;
  const hay = [d.name, d.designCode, d.category, d.suitableGarment, d.fabricType, d.neck, d.sleeve, ...d.tags, ...(d.occasions ?? []), ...(d.style ?? []), ...(d.colorIds ?? []).map((id) => colorById(id)?.name)];
  return hay.some((h) => !!h && h.toLowerCase().includes(needle));
}

export function CatalogueProvider({ children }: { children: ReactNode }) {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<Category>('For You');
  const [filters, setFilters] = useState<DesignFilters>(EMPTY_FILTERS);

  const facets = useMemo<Facets>(() => {
    const fabricIds = new Set(seedDesigns.flatMap((d) => d.recommendedFabricIds ?? []));
    return {
      neck: uniq(seedDesigns.map((d) => d.neck)),
      sleeve: uniq(seedDesigns.map((d) => d.sleeve)),
      occasion: uniq(seedDesigns.flatMap((d) => d.occasions ?? [])),
      fabric: fabricCatalogue.filter((f) => fabricIds.has(f.id)).map((f) => ({ id: f.id, name: f.name })),
      colour: uniq(seedDesigns.flatMap((d) => d.colorIds ?? [])),
      style: uniq(seedDesigns.flatMap((d) => d.style ?? [])),
    };
  }, []);

  const filtered = useMemo(() => {
    const bands = PRICE_BANDS.filter((b) => filters.price.includes(b.id));
    // Palette shades / custom colours are resolved to the base swatch ids designs are tagged with.
    const wantedColours = Array.from(new Set(filters.colour.map(baseIdForColour)));
    return seedDesigns.filter((d) => {
      if (!(activeCategory === 'For You' || activeCategory === 'All' || d.category === activeCategory)) return false;
      if (!matchesQuery(d, query)) return false;
      if (filters.neck.length && !(d.neck && filters.neck.includes(d.neck))) return false;
      if (filters.sleeve.length && !(d.sleeve && filters.sleeve.includes(d.sleeve))) return false;
      if (!hasAny(d.occasions, filters.occasion)) return false;
      if (!hasAny(d.recommendedFabricIds, filters.fabric)) return false;
      if (!hasAny(d.colorIds, wantedColours)) return false;
      if (!hasAny(d.style, filters.style)) return false;
      if (bands.length && !bands.some((b) => d.price >= b.min && (b.max === null || d.price < b.max))) return false;
      if (filters.trendingOnly && !d.trending) return false;
      if (filters.bridalOnly && !isBridal(d)) return false;
      if (filters.offersOnly && !isOnOffer(d)) return false;
      return true;
    });
  }, [query, activeCategory, filters]);

  const trending = useMemo(() => seedDesigns.filter((d) => d.trending), []);

  const toggleFilter = useCallback((key: ListFilterKey, value: string) => {
    setFilters((f) => ({ ...f, [key]: f[key].includes(value) ? f[key].filter((v) => v !== value) : [...f[key], value] }));
  }, []);
  const setFlag = useCallback((key: 'trendingOnly' | 'bridalOnly' | 'offersOnly', value: boolean) => setFilters((f) => ({ ...f, [key]: value })), []);
  const clearFilters = useCallback(() => setFilters(EMPTY_FILTERS), []);

  const activeFilterCount =
    filters.neck.length + filters.sleeve.length + filters.occasion.length + filters.fabric.length + filters.colour.length + filters.style.length + filters.price.length +
    (filters.trendingOnly ? 1 : 0) + (filters.bridalOnly ? 1 : 0) + (filters.offersOnly ? 1 : 0);

  return (
    <CatalogueContext.Provider
      value={{ designs: seedDesigns, filtered, trending, query, setQuery, activeCategory, setActiveCategory, filters, facets, toggleFilter, setFlag, clearFilters, activeFilterCount }}
    >
      {children}
    </CatalogueContext.Provider>
  );
}

export function useCatalogue() {
  const ctx = useContext(CatalogueContext);
  if (!ctx) throw new Error('useCatalogue must be used within CatalogueProvider');
  return ctx;
}