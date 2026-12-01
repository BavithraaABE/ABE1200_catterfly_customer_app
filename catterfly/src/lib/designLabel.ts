// LOCATION: src/lib/designLabel.ts   (NEW file)
// Customer-facing label for a design. Catalogue Chudi materials are shown by a short material ID in the same style as the
// customization option IDs (CF-SH-01, CF-FN-01 ...) instead of a descriptive name ("Lavender Floral Cotton Chudi").
//
//   Cotton        CAT-COT-001 … 010  ->  CF-MC-01 … CF-MC-10
//   Cotton Silk   CAT-CS-011  … 020  ->  CF-MS-01 … CF-MS-10
//   Linen         CAT-LIN-021 … 030  ->  CF-ML-01 … CF-ML-10
//
// The mapping is derived from the catalogue code, so nothing new has to be stored and the two codes always stay in step.
import type { Design } from '../types';

const MATERIAL_ID_RULES: Record<string, { prefix: string; offset: number }> = {
  COT: { prefix: 'CF-MC', offset: 0 },
  CS: { prefix: 'CF-MS', offset: 10 },
  LIN: { prefix: 'CF-ML', offset: 20 },
};

/** "CAT-COT-001" -> "CF-MC-01". Falls back to the catalogue code (or id) if it does not match the pattern. */
export function chudiMaterialId(design: Pick<Design, 'id' | 'designCode'>): string {
  const code = design.designCode ?? design.id;
  const m = /^CAT-(COT|CS|LIN)-(\d+)$/.exec(code);
  if (!m) return code;
  const rule = MATERIAL_ID_RULES[m[1]];
  const n = parseInt(m[2], 10) - rule.offset;
  return `${rule.prefix}-${String(n).padStart(2, '0')}`;
}

export function designLabel(design: Pick<Design, 'id' | 'name' | 'category' | 'designCode' | 'isCustom'>): string {
  if (design.category === 'Chudi' && !design.isCustom && design.designCode) return chudiMaterialId(design);
  return design.name;
}