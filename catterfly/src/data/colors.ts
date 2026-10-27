// LOCATION: src/data/colors.ts   (REPLACE the existing file)
/**
 * Shared color swatch palette.
 *
 * Both the Designs catalogue filter and the "Choose Your Fabric" color
 * filter reference designs/fabrics by these `id`s (see `colorIds` on
 * `Design` in `types/index.ts` and on `CustomOption` in `data/customize.ts`),
 * so there is exactly one place to add/rename/re-color a swatch and every
 * filter picks it up automatically.
 */
export interface ColorSwatch {
  id: string;
  name: string;
  hex: string;
}

export const COLOR_SWATCHES: ColorSwatch[] = [
  { id: 'red', name: 'Red', hex: '#c0392b' },
  { id: 'maroon', name: 'Maroon', hex: '#6b1f2a' },
  { id: 'wine', name: 'Wine', hex: '#5c1a3d' },
  { id: 'pink', name: 'Pink', hex: '#e07a9e' },
  { id: 'blush', name: 'Blush', hex: '#f0c9c9' },
  { id: 'pastel', name: 'Pastel', hex: '#f7d9e3' },
  { id: 'orange', name: 'Orange', hex: '#e08a3c' },
  { id: 'gold', name: 'Gold', hex: '#c9a24b' },
  { id: 'yellow', name: 'Yellow', hex: '#e6c34a' },
  { id: 'green', name: 'Green', hex: '#3f7d54' },
  { id: 'teal', name: 'Teal', hex: '#2d7d7d' },
  { id: 'blue', name: 'Blue', hex: '#3b5fa0' },
  { id: 'royal-blue', name: 'Royal Blue', hex: '#2a3f8f' },
  { id: 'purple', name: 'Purple', hex: '#6b3fa0' },
  { id: 'ivory', name: 'Ivory', hex: '#f4ecd8' },
  { id: 'white', name: 'White', hex: '#ffffff' },
  { id: 'black', name: 'Black', hex: '#1c1c1c' },
  { id: 'brown', name: 'Brown', hex: '#6b4a2f' },
];

export function colorById(id: string): ColorSwatch | undefined {
  return COLOR_SWATCHES.find((c) => c.id === id);
}

/* ------------------------------------------------------------------ */
/* Extended palette (Designs filter)                                   */
/* ------------------------------------------------------------------ */
/**
 * Every shade below maps to one of the base `COLOR_SWATCHES` ids (`base`), because that is how
 * designs are tagged (`colorIds`). So picking "Crimson" shows all designs tagged `red`, "Burgundy"
 * shows `maroon`, and so on. Add shades freely — just point `base` at an existing swatch id.
 * Fabric filter still uses COLOR_SWATCHES only, so it is unchanged.
 */
export interface PaletteShade {
  name: string;
  hex: string;
  base: string;
}
export interface PaletteFamily {
  id: string;
  name: string;
  shades: PaletteShade[];
}

const s = (name: string, hex: string, base: string): PaletteShade => ({ name, hex, base });

export const PALETTE_FAMILIES: PaletteFamily[] = [
  { id: 'reds', name: 'Reds', shades: [
    s('Crimson', '#dc143c', 'red'), s('Scarlet', '#e53935', 'red'), s('Cherry', '#c0392b', 'red'), s('Coral Red', '#e8574a', 'red'),
    s('Brick', '#a63d2f', 'red'), s('Rust', '#a0452a', 'red'), s('Burgundy', '#800020', 'maroon'), s('Maroon', '#6b1f2a', 'maroon'),
    s('Oxblood', '#4a0e17', 'maroon'), s('Wine', '#5c1a3d', 'wine'), s('Mulberry', '#7a2a55', 'wine'), s('Plum Wine', '#6d2147', 'wine'),
  ] },
  { id: 'pinks', name: 'Pinks', shades: [
    s('Hot Pink', '#ff4f9a', 'pink'), s('Rani Pink', '#d81b72', 'pink'), s('Rose', '#e07a9e', 'pink'), s('Salmon', '#f08a82', 'pink'),
    s('Peach', '#f9b59a', 'blush'), s('Blush', '#f0c9c9', 'blush'), s('Dusty Rose', '#d3a1a8', 'blush'), s('Baby Pink', '#f7d9e3', 'pastel'),
    s('Lilac Pink', '#ecc8e0', 'pastel'), s('Powder', '#fbe4ec', 'pastel'), s('Fuchsia', '#c2185b', 'pink'), s('Magenta', '#b0206f', 'wine'),
  ] },
  { id: 'warm', name: 'Oranges & Golds', shades: [
    s('Tangerine', '#f28c28', 'orange'), s('Orange', '#e08a3c', 'orange'), s('Saffron', '#f4a020', 'orange'), s('Terracotta', '#c8693f', 'orange'),
    s('Mustard', '#d4a62a', 'gold'), s('Antique Gold', '#c9a24b', 'gold'), s('Champagne', '#e3cfa0', 'gold'), s('Bronze', '#a97c3f', 'gold'),
    s('Lemon', '#f2e04a', 'yellow'), s('Sunflower', '#e6c34a', 'yellow'), s('Turmeric', '#e1ad01', 'yellow'), s('Butter', '#f5e7a6', 'yellow'),
  ] },
  { id: 'greens', name: 'Greens', shades: [
    s('Emerald', '#0b8f5a', 'green'), s('Bottle Green', '#0f5b3a', 'green'), s('Forest', '#2f6b45', 'green'), s('Leaf', '#3f7d54', 'green'),
    s('Olive', '#6b7a35', 'green'), s('Moss', '#5d7a4a', 'green'), s('Sage', '#9bb08c', 'green'), s('Mint', '#a8dcc0', 'green'),
    s('Pista', '#bcd9a0', 'green'), s('Lime', '#a6c93a', 'green'), s('Peacock', '#0e7c86', 'teal'), s('Teal', '#2d7d7d', 'teal'),
  ] },
  { id: 'blues', name: 'Blues', shades: [
    s('Sky', '#7ec8ee', 'blue'), s('Powder Blue', '#a9c8e6', 'blue'), s('Cornflower', '#6f8fd8', 'blue'), s('Denim', '#3b5fa0', 'blue'),
    s('Cobalt', '#2f55c8', 'royal-blue'), s('Royal Blue', '#2a3f8f', 'royal-blue'), s('Sapphire', '#1f3a93', 'royal-blue'), s('Navy', '#1b2a5c', 'royal-blue'),
    s('Midnight', '#121d44', 'royal-blue'), s('Turquoise', '#27b3b0', 'teal'), s('Aqua', '#6fd3cf', 'teal'), s('Petrol', '#1f5f6b', 'teal'),
  ] },
  { id: 'purples', name: 'Purples', shades: [
    s('Lavender', '#c9b6e8', 'purple'), s('Lilac', '#b58fd8', 'purple'), s('Orchid', '#a05fc0', 'purple'), s('Amethyst', '#8a4fc0', 'purple'),
    s('Purple', '#6b3fa0', 'purple'), s('Violet', '#5a2d91', 'purple'), s('Grape', '#4b2a78', 'purple'), s('Aubergine', '#3b1d52', 'wine'),
    s('Royal Plum', '#3b0a45', 'wine'), s('Mauve', '#a6779c', 'wine'),
  ] },
  { id: 'neutrals', name: 'Neutrals', shades: [
    s('White', '#ffffff', 'white'), s('Off White', '#f8f4ee', 'white'), s('Ivory', '#f4ecd8', 'ivory'), s('Cream', '#efe0bd', 'ivory'),
    s('Beige', '#d9c2a0', 'ivory'), s('Sand', '#c8ad85', 'brown'), s('Camel', '#b88a54', 'brown'), s('Tan', '#a67b50', 'brown'),
    s('Brown', '#6b4a2f', 'brown'), s('Chocolate', '#4a2f1d', 'brown'), s('Silver', '#c4c4c8', 'white'), s('Grey', '#8a8a90', 'black'),
    s('Charcoal', '#3b3b42', 'black'), s('Black', '#1c1c1c', 'black'),
  ] },
];

export const PALETTE_SHADES: PaletteShade[] = PALETTE_FAMILIES.flatMap((f) => f.shades);

/* ---------- colour maths (no dependencies) ---------- */

function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  return [parseInt(h.slice(0, 2), 16) || 0, parseInt(h.slice(2, 4), 16) || 0, parseInt(h.slice(4, 6), 16) || 0];
}

function hexToLab(hex: string): [number, number, number] {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  const x = (r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047;
  const y = r * 0.2126 + g * 0.7152 + b * 0.0722;
  const z = (r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}

/** Perceptual distance (CIE76) between two hex colours. */
export function colourDistance(a: string, b: string): number {
  const A = hexToLab(a);
  const B = hexToLab(b);
  return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]);
}

/** HSL (h 0-360, s/l 0-1) -> '#rrggbb'. */
export function hslToHex(h: number, s: number, l: number): string {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const to = (v: number) => Math.round(v * 255).toString(16).padStart(2, '0');
  return `#${to(f(0))}${to(f(8))}${to(f(4))}`;
}

/** True when a swatch is light enough that a white tick would be unreadable. */
export function isLightColour(hex: string): boolean {
  const [r, g, b] = hexToRgb(hex);
  return 0.299 * r + 0.587 * g + 0.114 * b > 170;
}

/**
 * Maps ANY filter value to the base swatch id designs are tagged with:
 *  - a base swatch id            -> itself
 *  - a palette shade's hex       -> that shade's curated `base`
 *  - any other hex (custom pick) -> the perceptually nearest base swatch
 */
export function baseIdForColour(value: string): string {
  if (colorById(value)) return value;
  const hex = value.toLowerCase();
  const shade = PALETTE_SHADES.find((x) => x.hex.toLowerCase() === hex);
  if (shade) return shade.base;
  // Clearly coloured picks (e.g. sky blue) should not fall back to a near-white swatch.
  const chroma = (h: string) => { const l = hexToLab(h); return Math.hypot(l[1], l[2]); };
  const vivid = chroma(hex) >= 18;
  let best = COLOR_SWATCHES[0].id;
  let bestD = Infinity;
  for (const sw of COLOR_SWATCHES) {
    if (vivid && chroma(sw.hex) < 18) continue;
    const d = colourDistance(hex, sw.hex);
    if (d < bestD) { bestD = d; best = sw.id; }
  }
  return best;
}

/** Display info for a filter value (base id or hex). */
export function describeColour(value: string): { name: string; hex: string } {
  const base = colorById(value);
  if (base) return { name: base.name, hex: base.hex };
  const shade = PALETTE_SHADES.find((x) => x.hex.toLowerCase() === value.toLowerCase());
  if (shade) return { name: shade.name, hex: shade.hex };
  return { name: value.toUpperCase(), hex: value };
}