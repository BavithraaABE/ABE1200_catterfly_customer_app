// LOCATION: src/data/designs.ts   (REPLACE the existing file)
// CHANGES: + 30 Chudi catalogue designs (d13–d42) built from the CAT-COT / CAT-CS / CAT-LIN pictures,
//          + 'Chudi' category, + sample mrp / rating for the Myntra-style catalogue cards.
import type { Design } from '../types';

// NOTE: `colorIds` below are a best-guess tagging based on each design's name
// / thumbnail so the color filter has real data to work with. Swap these for
// the actual dominant colors of each product photo whenever convenient —
// ids must match one of the swatches in `data/colors.ts`.
const baseDesigns: Design[] = [
  {
    id: 'd1', name: 'Floral Embroidered Blouse', category: 'Blouse', price: 1299, tags: ['Floral', 'Embroidered'], trending: true, gradient: 'from-blush to-royal', colorIds: ['pink', 'green', 'ivory'],
    images: {
      full: 'Floral_Embroidered_Blouse_Front_view.png',
      side: 'Floral_Embroidered_Blouse_side_view.png',
      back: 'Floral_Embroidered_Blouse_Back_view.png',
      closeup1: 'Floral_Embroidered_Blouse_Close1_view.png',
      closeup2: 'Floral_Embroidered_Blouse_Close2_view.png',
    },
  },
  {
    id: 'd2', name: 'Banarasi Silk Saree Blouse', category: 'Blouse', price: 2499, tags: ['Silk', 'Traditional'], aiPick: true, gradient: 'from-gold to-royal', colorIds: ['maroon', 'gold'],
    images: {
      full: 'Banarasi_silk_saree_front_view.png',
      side: 'Banarasi_silk_saree_side_view.png',
      back: 'Banarasi_silk_saree_back_view.png',
      closeup1: 'Banarasi_silk_saree_close1_view.png',
      closeup2: 'Banarasi_silk_saree_close2_view.png',
    },
  },
  {
    id: 'd3', name: 'Pastel Anarkali Kurti', category: 'Kurti', price: 2199, tags: ['Pastel', 'Flowy'], gradient: 'from-blush-light to-blush', colorIds: ['pastel', 'blush'],
    images: {
      full: 'Pastel_Anarkali_Kurti_front_view.png',
      side: 'Pastel_Anarkali_Kurti_side_view.png',
      back: 'Pastel_Anarkali_Kurti_back_view.png',
      closeup1: 'Pastel_Anarkali_Kurti_close1_view.png',
      closeup2: 'Pastel_Anarkali_Kurti_close2_view.png',
    },
  },
  {
    id: 'd4', name: 'Mirror-Work Anarkali Suit', category: 'Kurti', price: 2999, tags: ['Mirror Work'], trending: true, gradient: 'from-royal-light to-royal', colorIds: ['royal-blue', 'purple'],
    images: {
      full: 'Mirror_Work_Anarkali_Suit_full_view.png',
      side: 'Mirror_Work_Anarkali_Suit_side_view.png',
      back: 'Mirror_Work_Anarkali_Suit_back_view.png',
      closeup1: 'Mirror_Work_Anarkali_Suit_close1_view.png',
      closeup2: 'Mirror_Work_Anarkali_Suit_close2_view.png',
    },
  },
  {
    id: 'd5', name: 'Pastel Layered Lehenga', category: 'Lehenga', price: 4499, tags: ['Layered', 'Pastel'], gradient: 'from-gold-light to-gold-dark', colorIds: ['pastel', 'gold'],
    images: {
      full: 'Pastel_Layered_Lehenga_full_view.png',
      side: 'Pastel_Layered_Lehenga_side_view.png',
      back: 'Pastel_Layered_Lehenga_back_view.png',
      closeup1: 'Pastel_Layered_Lehenga_close1_view.png',
      closeup2: 'Pastel_Layered_Lehenga_close2_view.png',
    },
  },
  {
    id: 'd6', name: 'Royal Silk Lehenga', category: 'Lehenga', price: 6999, tags: ['Silk', 'Zari'], aiPick: true, gradient: 'from-royal to-blush', colorIds: ['royal-blue', 'maroon'],
    images: {
      full: 'Royal_Silk_Lehenga_front_view.png',
      side: 'Royal_Silk_Lehenga_side_view.png',
      back: 'Royal_Silk_Lehenga_back_view.png',
      closeup1: 'Royal_Silk_Lehenga_close1_view.png',
      closeup2: 'Royal_Silk_Lehenga_close2_view.png',
    },
  },
  {
    id: 'd7', name: 'Zardozi Bridal Lehenga', category: 'Bridal', price: 18999, tags: ['Zardozi', 'Heavy Work'], trending: true, gradient: 'from-royal-dark to-gold-dark', colorIds: ['maroon', 'gold'],
    images: {
      full: 'Zardozi_Bridal_Lehenga_front_view.png',
      side: 'Zardozi_Bridal_Lehenga_side_view.png',
      back: 'Zardozi_Bridal_Lehenga_back_view.png',
      closeup1: 'Zardozi_Bridal_Lehenga_close1_view.png',
      closeup2: 'Zardozi_Bridal_Lehenga_close2_view.png',
    },
  },
  {
    id: 'd8', name: 'Ivory Gold Bridal Saree', category: 'Bridal', price: 15999, tags: ['Saree', 'Gold Thread'], aiPick: true, gradient: 'from-gold to-royal-light', colorIds: ['ivory', 'gold'],
    images: {
      full: 'Ivory_Gold_Bridal_Saree_front_view.png',
      side: 'Ivory_Gold_Bridal_Saree_side_view.png',
      back: 'Ivory_Gold_Bridal_Saree_back_view.png',
      closeup1: 'Ivory_Gold_Bridal_Saree_close1_view.png',
      closeup2: 'Ivory_Gold_Bridal_Saree_close2_view.png',
    },
  },
  {
    id: 'd9', name: 'Hand-Embroidered Blouse', category: 'Blouse', price: 1799, tags: ['Handwork'], gradient: 'from-blush to-gold', colorIds: ['pink', 'gold'],
    images: {
      full: 'Hand_Embroidered_Blouse_front_view.png',
      side: 'Hand_Embroidered_Blouse_side_view.png',
      back: 'Hand_Embroidered_Blouse_back_view.png',
      closeup1: 'Hand_Embroidered_Blouse_close1_view.png',
      closeup2: 'Hand_Embroidered_Blouse_close2_view.png',
    },
  },
  {
    id: 'd10', name: 'Chikankari Kurti', category: 'Kurti', price: 1999, tags: ['Chikankari'], gradient: 'from-ivory to-blush-light', colorIds: ['white', 'ivory'],
    images: {
      full: 'Chikankari_Kurti_front_view.png',
      side: 'Chikankari_Kurti_side_view.png',
      back: 'Chikankari_Kurti_back_view.png',
      closeup1: 'Chikankari_Kurti_close1_view.png',
      closeup2: 'Chikankari_Kurti_close2_view.png',
    },
  },
  {
    id: 'd11', name: 'Georgette Party Lehenga', category: 'Lehenga', price: 3999, tags: ['Georgette'], gradient: 'from-blush to-royal-light', colorIds: ['pink', 'royal-blue'],
    images: {
      full: 'Georgette_Party_Lehenga_front_view.png',
      side: 'Georgette_Party_Lehenga_side_view.png',
      back: 'Georgette_Party_Lehenga_back_view.png',
      closeup1: 'Georgette_Party_Lehenga_close1_view.png',
      closeup2: 'Georgette_Party_Lehenga_close2_view.png',
    },
  },
  {
    id: 'd12', name: 'Kanjivaram Bridal Drape', category: 'Bridal', price: 21999, tags: ['Kanjivaram'], gradient: 'from-royal to-gold-dark', colorIds: ['maroon', 'gold'],
    images: {
      full: 'Kanjivaram_Bridal_Drape_front_view.png',
      side: 'Kanjivaram_Bridal_Drape_side_view.png',
      back: 'Kanjivaram_Bridal_Drape_back_view.png',
      closeup1: 'Kanjivaram_Bridal_Drape_close1_view.png',
      closeup2: 'Kanjivaram_Bridal_Drape_close2_view.png',
    },
  },
];

// ---------------------------------------------------------------------------
// CHUDI CATALOGUE — one row per picture pair in Catalogue_pictures/
//   "<code>a.png" = model / mannequin view (card photo)   "<code>.png" = boxed material view (2nd photo)
// Columns: code, name, fabric, colour ids, tags.
// PRICES below are PLACEHOLDERS per fabric — set your real prices in CHUDI_PRICE / per-row `price`.
// ---------------------------------------------------------------------------
type ChudiFabric = 'Cotton' | 'Cotton Silk' | 'Linen';
const CHUDI_PRICE: Record<ChudiFabric, { price: number; mrp: number }> = {
  'Cotton': { price: 1499, mrp: 2499 },
  'Cotton Silk': { price: 2299, mrp: 3799 },
  'Linen': { price: 1899, mrp: 2999 },
};
const CHUDI_ROWS: [string, string, ChudiFabric, string[], string[], ('trending' | 'aiPick')?][] = [
  ['CAT-COT-001', 'Lavender Floral Cotton Chudi', 'Cotton', ['purple', 'pastel'], ['Floral', 'Embroidered'], 'trending'],
  ['CAT-COT-002', 'Charcoal Geometric Cotton Chudi', 'Cotton', ['black'], ['Geometric']],
  ['CAT-COT-003', 'Mustard Block Print Cotton Chudi', 'Cotton', ['yellow', 'maroon'], ['Block Print']],
  ['CAT-COT-004', 'Forest Green Printed Cotton Chudi', 'Cotton', ['green'], ['Printed']],
  ['CAT-COT-005', 'Dusty Rose Cotton Chudi', 'Cotton', ['pink'], ['Printed']],
  ['CAT-COT-006', 'Slate Blue Printed Cotton Chudi', 'Cotton', ['blue'], ['Printed']],
  ['CAT-COT-007', 'Peach Chikan Cotton Chudi', 'Cotton', ['orange', 'blush'], ['Chikankari']],
  ['CAT-COT-008', 'Maroon Printed Cotton Chudi', 'Cotton', ['maroon'], ['Printed']],
  ['CAT-COT-009', 'Teal Printed Cotton Chudi', 'Cotton', ['teal'], ['Printed']],
  ['CAT-COT-010', 'Ivory Floral Cotton Chudi', 'Cotton', ['ivory', 'white'], ['Floral']],
  ['CAT-CS-011', 'Maroon Zari Cotton Silk Chudi', 'Cotton Silk', ['maroon', 'gold'], ['Zari', 'Woven'], 'aiPick'],
  ['CAT-CS-012', 'Royal Blue Zari Cotton Silk Chudi', 'Cotton Silk', ['royal-blue', 'gold'], ['Zari', 'Woven'], 'trending'],
  ['CAT-CS-013', 'Emerald Butta Cotton Silk Chudi', 'Cotton Silk', ['green', 'gold'], ['Butta', 'Woven']],
  ['CAT-CS-014', 'Rose Pink Cotton Silk Chudi', 'Cotton Silk', ['pink', 'gold'], ['Zari', 'Woven']],
  ['CAT-CS-015', 'Purple Butta Cotton Silk Chudi', 'Cotton Silk', ['purple', 'gold'], ['Butta', 'Woven']],
  ['CAT-CS-016', 'Wine Zari Cotton Silk Chudi', 'Cotton Silk', ['wine', 'gold'], ['Zari', 'Woven']],
  ['CAT-CS-017', 'Turquoise Cotton Silk Chudi', 'Cotton Silk', ['teal', 'gold'], ['Zari', 'Woven']],
  ['CAT-CS-018', 'Mustard Gold Cotton Silk Chudi', 'Cotton Silk', ['yellow', 'gold'], ['Butta', 'Woven']],
  ['CAT-CS-019', 'Peach Zari Cotton Silk Chudi', 'Cotton Silk', ['orange', 'gold'], ['Zari', 'Woven']],
  ['CAT-CS-020', 'Champagne Beige Cotton Silk Chudi', 'Cotton Silk', ['ivory', 'gold'], ['Zari', 'Woven']],
  ['CAT-LIN-021', 'Sage Green Floral Linen Chudi', 'Linen', ['green'], ['Floral', 'Printed']],
  ['CAT-LIN-022', 'Sky Blue Linen Chudi', 'Linen', ['blue'], ['Printed']],
  ['CAT-LIN-023', 'Terracotta Printed Linen Chudi', 'Linen', ['orange', 'brown'], ['Printed']],
  ['CAT-LIN-024', 'Cream Chikan Linen Chudi', 'Linen', ['ivory', 'white'], ['Chikankari']],
  ['CAT-LIN-025', 'Mauve Floral Linen Chudi', 'Linen', ['pink'], ['Floral', 'Printed']],
  ['CAT-LIN-026', 'Grey Striped Linen Chudi', 'Linen', ['black'], ['Striped']],
  ['CAT-LIN-027', 'Olive Leaf Print Linen Chudi', 'Linen', ['green'], ['Printed']],
  ['CAT-LIN-028', 'Peach Beige Linen Chudi', 'Linen', ['blush', 'orange'], ['Embroidered']],
  ['CAT-LIN-029', 'Teal Blue Printed Linen Chudi', 'Linen', ['teal', 'blue'], ['Printed'], 'trending'],
  ['CAT-LIN-030', 'Mustard Printed Linen Chudi', 'Linen', ['yellow'], ['Printed']],
];
const CHUDI_RATINGS = [4.3, 4.1, 4.4, 4.2, 4.5, 4.0, 4.6, 4.3, 4.2, 4.4];

const chudiDesigns: Design[] = CHUDI_ROWS.map(([code, name, fabric, colorIds, tags, flag], i) => {
  const box = code === 'CAT-LIN-021' ? `${code}.jpeg` : `${code}.png`;
  const p = CHUDI_PRICE[fabric];
  return {
    id: `d${13 + i}`, name, category: 'Chudi', price: p.price + (i % 3) * 100, mrp: p.mrp + (i % 3) * 100, rating: CHUDI_RATINGS[i % CHUDI_RATINGS.length],
    tags: [fabric, ...tags], fabricType: fabric, trending: flag === 'trending', aiPick: flag === 'aiPick', gradient: 'from-blush-light to-blush', colorIds, designCode: code,
    images: { full: `${code}a.png`, closeup1: box },
  };
});

// ---------------------------------------------------------------------------
// Catalogue attributes — BEST-GUESS tagging from each design's name/photo, like `colorIds` above.
// Correct them per design (or move them to the admin catalogue) when convenient.
// `recommendedFabricIds` must match a `fabricId` in the Material Catalogue.
// ---------------------------------------------------------------------------
type Attrs = Pick<Design, 'suitableGarment' | 'neck' | 'sleeve' | 'occasions' | 'style' | 'recommendedFabricIds' | 'availableOptions'>;
const OPT_BLOUSE = ['Neckline', 'Sleeve length', 'Back design', 'Colour', 'Lining'];
const OPT_KURTI = ['Neckline', 'Sleeve length', 'Length', 'Colour', 'Bottom wear'];
const OPT_CHUDI = ['Neckline', 'Sleeve length', 'Length', 'Bottom wear', 'Lining'];
const OPT_LEHENGA = ['Blouse neckline', 'Sleeve length', 'Colour', 'Lining', 'Dupatta'];

const ATTRS: Record<string, Attrs> = {
  d1: { suitableGarment: 'Saree Blouse', neck: 'Round', sleeve: 'Elbow', occasions: ['Festive', 'Casual'], style: ['Embroidered', 'Modern'], recommendedFabricIds: ['chanderi', 'cotton', 'georgette'], availableOptions: OPT_BLOUSE },
  d2: { suitableGarment: 'Saree Blouse', neck: 'Boat', sleeve: 'Elbow', occasions: ['Wedding', 'Festive'], style: ['Traditional'], recommendedFabricIds: ['banarasi-silk', 'kanjeevaram-silk', 'heavy-silk', 'brocade'], availableOptions: OPT_BLOUSE },
  d3: { suitableGarment: 'Kurti', neck: 'Round', sleeve: 'Three-quarter', occasions: ['Casual', 'Festive'], style: ['Modern', 'Flowy'], recommendedFabricIds: ['chanderi', 'georgette', 'crepe'], availableOptions: OPT_KURTI },
  d4: { suitableGarment: 'Anarkali Suit', neck: 'V-Neck', sleeve: 'Three-quarter', occasions: ['Festive', 'Party'], style: ['Traditional', 'Embellished'], recommendedFabricIds: ['georgette', 'heavy-silk', 'velvet'], availableOptions: OPT_KURTI },
  d5: { suitableGarment: 'Lehenga', neck: 'Round', sleeve: 'Sleeveless', occasions: ['Party', 'Engagement'], style: ['Modern', 'Layered'], recommendedFabricIds: ['georgette', 'organza', 'sheer-net'], availableOptions: OPT_LEHENGA },
  d6: { suitableGarment: 'Lehenga', neck: 'Boat', sleeve: 'Short', occasions: ['Wedding', 'Festive'], style: ['Traditional'], recommendedFabricIds: ['heavy-silk', 'banarasi-silk', 'raw-silk'], availableOptions: OPT_LEHENGA },
  d7: { suitableGarment: 'Bridal Lehenga', neck: 'Deep U', sleeve: 'Elbow', occasions: ['Bridal', 'Wedding'], style: ['Traditional', 'Heavy Work'], recommendedFabricIds: ['velvet', 'banarasi-silk', 'brocade'], availableOptions: OPT_LEHENGA },
  d8: { suitableGarment: 'Bridal Saree', neck: 'Boat', sleeve: 'Elbow', occasions: ['Bridal', 'Wedding'], style: ['Traditional', 'Heavy Work'], recommendedFabricIds: ['kanjeevaram-silk', 'banarasi-silk', 'jamdani-silk'], availableOptions: OPT_BLOUSE },
  d9: { suitableGarment: 'Saree Blouse', neck: 'Square', sleeve: 'Short', occasions: ['Festive', 'Wedding'], style: ['Embroidered', 'Traditional'], recommendedFabricIds: ['raw-silk', 'cotton', 'chanderi'], availableOptions: OPT_BLOUSE },
  d10: { suitableGarment: 'Kurti', neck: 'Round', sleeve: 'Three-quarter', occasions: ['Casual', 'Daily wear'], style: ['Traditional', 'Handwork'], recommendedFabricIds: ['cotton', 'georgette', 'khadi'], availableOptions: OPT_KURTI },
  d11: { suitableGarment: 'Lehenga', neck: 'V-Neck', sleeve: 'Sleeveless', occasions: ['Party', 'Engagement'], style: ['Modern'], recommendedFabricIds: ['georgette', 'crepe', 'satin-silk'], availableOptions: OPT_LEHENGA },
  d12: { suitableGarment: 'Bridal Saree', neck: 'Boat', sleeve: 'Elbow', occasions: ['Bridal', 'Wedding'], style: ['Traditional'], recommendedFabricIds: ['kanjeevaram-silk', 'banarasi-silk'], availableOptions: OPT_BLOUSE },
};

const CHUDI_ATTRS: Record<ChudiFabric, Attrs> = {
  'Cotton': { suitableGarment: 'Chudi / Salwar Material', occasions: ['Casual', 'Daily wear'], style: ['Traditional'], recommendedFabricIds: ['cotton'], availableOptions: OPT_CHUDI },
  'Cotton Silk': { suitableGarment: 'Chudi / Salwar Material', occasions: ['Festive', 'Party'], style: ['Traditional', 'Woven'], recommendedFabricIds: ['cotton', 'matte-silk'], availableOptions: OPT_CHUDI },
  'Linen': { suitableGarment: 'Chudi / Salwar Material', occasions: ['Casual', 'Festive'], style: ['Modern'], recommendedFabricIds: ['linen'], availableOptions: OPT_CHUDI },
};

// SAMPLE strike-through price + star rating for the existing (non-Chudi) designs so every card looks the same.
// Replace with real values, or delete an entry to hide that line on the card.
const EXTRAS: Record<string, { mrp: number; rating: number }> = {
  d1: { mrp: 1999, rating: 4.4 }, d2: { mrp: 3799, rating: 4.6 }, d3: { mrp: 3299, rating: 4.2 }, d4: { mrp: 4499, rating: 4.5 },
  d5: { mrp: 6499, rating: 4.3 }, d6: { mrp: 9999, rating: 4.7 }, d7: { mrp: 26999, rating: 4.8 }, d8: { mrp: 22999, rating: 4.6 },
  d9: { mrp: 2699, rating: 4.1 }, d10: { mrp: 2999, rating: 4.4 }, d11: { mrp: 5999, rating: 4.2 }, d12: { mrp: 31999, rating: 4.9 },
};

const CODE_PREFIX: Record<Design['category'], string> = { Chudi: 'CH', Blouse: 'BL', Kurti: 'KU', Lehenga: 'LE', Bridal: 'BR' };

/** "CF-BL-001" — one stable ID shown to customers and Representatives. */
export function designCodeFor(d: Pick<Design, 'id' | 'category' | 'designCode'>): string {
  if (d.designCode) return d.designCode;
  const n = parseInt(d.id.replace(/\D/g, ''), 10);
  return `CF-${CODE_PREFIX[d.category] ?? 'XX'}-${Number.isFinite(n) ? String(n).padStart(3, '0') : d.id.toUpperCase()}`;
}

export const designs: Design[] = [...baseDesigns, ...chudiDesigns].map((d) => ({
  ...d,
  ...(d.category === 'Chudi' ? CHUDI_ATTRS[d.fabricType as ChudiFabric] : ATTRS[d.id]),
  ...(EXTRAS[d.id] ?? {}),
  designCode: designCodeFor(d),
}));

export const categories: Design['category'][] = ['Chudi', 'Blouse', 'Kurti', 'Lehenga', 'Bridal'];