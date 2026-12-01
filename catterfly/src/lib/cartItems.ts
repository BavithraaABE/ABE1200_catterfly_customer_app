// LOCATION: src/lib/cartItems.ts   (NEW file)
// Unified cart helpers: ONE cart holds both journeys, and every line decides for itself whether it is
//   'material' = unstitched fabric only (no measurements, no tailoring)   or   'stitch' = Material + Stitching.
// Stitching is a property of the individual line — it is never applied to the other lines in the cart.
import type { CartItem, Design } from '../types';
import { PRICING } from './orderSummary';

export type CartItemKind = 'material' | 'stitch';

/**
 * A line is Material + Stitching only when the customer built it through "Start Customization -> Made-to-Measure" (d.isCustom),
 * or it is a non-Chudi ready design that is stitched to order. A Chudi picked from the catalogue and simply added to the cart,
 * and a material bought from Shop Materials, are MATERIAL ONLY.
 */
export const isCatalogueChudi = (d: Design): boolean => d.category === 'Chudi' && !d.isCustom && !d.isMaterialPurchase;
export const cartItemKind = (d: Design): CartItemKind => (d.isMaterialPurchase || isCatalogueChudi(d) ? 'material' : 'stitch');

/** Tailoring charge of ONE line (0 for material-only lines). Same rule as the order summary (PRICING.stitching per garment). */
export const tailoringCharge = (item: CartItem): number => (cartItemKind(item.design) === 'stitch' ? PRICING.stitching * item.quantity : 0);

/** Extra charge set by CATTERFLY after reviewing uploaded designs (0 until then). Shown on the line; added at order time. */
export const additionalCharge = (d: Design): number => d.designStudio?.additionalCharge ?? 0;

/** Line total shown in the cart: price × quantity + tailoring (additional charges are confirmed after review, so they are not guessed here). */
export const lineTotal = (item: CartItem): number => item.design.price * item.quantity + tailoringCharge(item);

export const cartSummary = (items: CartItem[]) => {
  const material = items.filter((i) => cartItemKind(i.design) === 'material').length;
  return { material, stitch: items.length - material, total: items.reduce((n, i) => n + lineTotal(i), 0) };
};