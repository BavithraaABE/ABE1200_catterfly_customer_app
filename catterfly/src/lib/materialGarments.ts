// LOCATION: src/lib/materialGarments.ts   (NEW file)
// Requirement 15.3 (future enhancement) — "Multiple garments from one material".
// GROUNDWORK ONLY: pure functions, nothing in the app calls them yet, so current behaviour is unchanged. When the feature is switched on, the
// Material Details / Shop & Stitch screens can call `fitGarments()` to answer "does this material have enough fabric for a chudi top + a blouse?".
//
// Fabric on hand = (set size in metres) x (sets in stock), where the set size is read from the material's `dimensions` text, e.g.
//   "Top 2.5 m · Bottom 2.5 m · Dupatta 2.25 m · Width 44 in"   ->   7.25 m per set.
// If the set size cannot be read, `fitGarments` says so (known: false) and the caller should keep the normal "one garment per material" flow.
// The per-garment fabric requirement is Admin-tunable: pass `requirements` to override DEFAULT_GARMENT_METRES.
import type { Material } from './materialCatalogue';

export type GarmentKind = 'chudi_top' | 'chudi_bottom' | 'chudi_set' | 'kurti' | 'blouse';

/** Fabric needed per garment, in metres (typical values — Admin should own the real numbers). */
export const DEFAULT_GARMENT_METRES: Record<GarmentKind, number> = {
  chudi_top: 2.5,
  chudi_bottom: 2.5,
  chudi_set: 5.25, // top + bottom + dupatta
  kurti: 2.5,
  blouse: 1,
};

/** Total metres in ONE unit of the material (a "set"), or null when the catalogue text has no readable lengths. */
export function metresPerSet(m: Pick<Material, 'dimensions' | 'top' | 'bottom' | 'dupatta'>): number | null {
  const parse = (text?: string): number[] => {
    if (!text) return [];
    const out: number[] = [];
    // "Top 2.5 m", "Bottom 2.5 m", "Dupatta 2.25 m" — width ("44 in") is deliberately not counted as length
    const re = /(top|bottom|dupatta|blouse|length)\D{0,6}?(\d+(?:\.\d+)?)\s*(?:m\b|mtr|metre|meter)/gi;
    let r: RegExpExecArray | null;
    while ((r = re.exec(text))) out.push(parseFloat(r[2]));
    return out;
  };
  const lengths = parse(m.dimensions);
  const total = lengths.length ? lengths.reduce((a, b) => a + b, 0) : [m.top, m.bottom, m.dupatta].flatMap(parse).reduce((a, b) => a + b, 0);
  return total > 0 ? Math.round(total * 100) / 100 : null;
}

export interface GarmentFit {
  /** false = the material's fabric quantity could not be worked out -> don't offer combinations */
  known: boolean;
  availableMetres: number;
  requiredMetres: number;
  fits: boolean;
  /** metres still free after the requested garments (never below 0) */
  leftoverMetres: number;
  /** how many MORE metres are needed when it does not fit */
  shortByMetres: number;
}

/** Can the requested garments (e.g. ['chudi_top', 'blouse']) all be cut from `sets` units of this material? */
export function fitGarments(
  material: Pick<Material, 'dimensions' | 'top' | 'bottom' | 'dupatta' | 'quantity'>,
  garments: GarmentKind[],
  sets = 1,
  requirements: Record<GarmentKind, number> = DEFAULT_GARMENT_METRES,
): GarmentFit {
  const perSet = metresPerSet(material);
  const required = Math.round(garments.reduce((sum, g) => sum + (requirements[g] ?? 0), 0) * 100) / 100;
  if (perSet === null) return { known: false, availableMetres: 0, requiredMetres: required, fits: garments.length <= 1, leftoverMetres: 0, shortByMetres: 0 };
  // never count more sets than are in stock
  const usableSets = Math.max(0, Math.min(sets, material.quantity));
  const available = Math.round(perSet * usableSets * 100) / 100;
  const fits = required <= available + 1e-9;
  return {
    known: true,
    availableMetres: available,
    requiredMetres: required,
    fits,
    leftoverMetres: fits ? Math.round((available - required) * 100) / 100 : 0,
    shortByMetres: fits ? 0 : Math.round((required - available) * 100) / 100,
  };
}