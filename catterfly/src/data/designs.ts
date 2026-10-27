// LOCATION: src/data/designs.ts   (REPLACE the existing file)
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
// Catalogue attributes — BEST-GUESS tagging from each design's name/photo, like `colorIds` above.
// Correct them per design (or move them to the admin catalogue) when convenient.
// `recommendedFabricIds` must match a `fabricId` in the Material Catalogue.
// ---------------------------------------------------------------------------
type Attrs = Pick<Design, 'suitableGarment' | 'neck' | 'sleeve' | 'occasions' | 'style' | 'recommendedFabricIds' | 'availableOptions'>;
const OPT_BLOUSE = ['Neckline', 'Sleeve length', 'Back design', 'Colour', 'Lining'];
const OPT_KURTI = ['Neckline', 'Sleeve length', 'Length', 'Colour', 'Bottom wear'];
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

const CODE_PREFIX: Record<Design['category'], string> = { Blouse: 'BL', Kurti: 'KU', Lehenga: 'LE', Bridal: 'BR' };

/** "CF-BL-001" — one stable ID shown to customers and Representatives. */
export function designCodeFor(d: Pick<Design, 'id' | 'category' | 'designCode'>): string {
  if (d.designCode) return d.designCode;
  const n = parseInt(d.id.replace(/\D/g, ''), 10);
  return `CF-${CODE_PREFIX[d.category] ?? 'XX'}-${Number.isFinite(n) ? String(n).padStart(3, '0') : d.id.toUpperCase()}`;
}

export const designs: Design[] = baseDesigns.map((d) => ({ ...d, ...ATTRS[d.id], designCode: designCodeFor(d) }));

export const categories: Design['category'][] = ['Blouse', 'Kurti', 'Lehenga', 'Bridal'];