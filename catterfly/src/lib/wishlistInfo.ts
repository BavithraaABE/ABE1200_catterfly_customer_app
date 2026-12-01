// LOCATION: src/lib/wishlistInfo.ts   (NEW file)
// Pure helpers the Wishlist screen uses to decide, per saved design:
//   1. is it available?  (derived from the LIVE Admin material catalogue — same rule as DesignDetail)
//   2. which offers apply to it, and what would it cost with the best one?
import type { Design, DesignCategory, Offer } from '../types';
import { availabilityOf, type Material } from './materialCatalogue';
import type { MaterialStatus } from '../contexts/MaterialContext';

/* ------------------------------------------------------------------ */
/* Availability                                                        */
/* ------------------------------------------------------------------ */

/** 'checking' = the live catalogue has not loaded yet (or is unreachable) — we don't guess. */
export type StockState = 'in_stock' | 'low_stock' | 'out_of_stock' | 'checking';

export function stockOf(design: Design, materials: Material[], status: MaterialStatus): StockState {
  // A design the customer built: depends on the one material they chose.
  if (design.materialId) {
    if (status !== 'ready') return 'checking';
    const m = materials.find((x) => x.id === design.materialId);
    return m ? availabilityOf(m) : 'out_of_stock';
  }

  // Catalogue design: available while at least one recommended fabric has stock.
  const fabricIds = design.recommendedFabricIds ?? [];
  if (fabricIds.length === 0) return 'in_stock'; // no material dependency
  if (status !== 'ready') return 'checking';

  const variants = materials.filter((m) => fabricIds.includes(m.fabricId));
  if (variants.length === 0) return 'out_of_stock'; // removed from the Admin catalogue
  const states = variants.map(availabilityOf);
  if (states.includes('in_stock')) return 'in_stock';
  if (states.includes('low_stock')) return 'low_stock';
  return 'out_of_stock';
}

/* ------------------------------------------------------------------ */
/* Offers                                                              */
/* ------------------------------------------------------------------ */

interface OfferRule {
  percent?: number;
  flat?: number;
  freeDelivery?: boolean;
  /** Offer applies only when the design price alone reaches this amount. */
  minOrder?: number;
  categories?: DesignCategory[];
}

/**
 * The `Offer` type only carries display text, so the rules live here, keyed by offer code.
 * Keep this in step with OffersContext (and your backend once offers come from there).
 * An offer with no rule below is simply not shown on the wishlist (we can't tell if it applies).
 */
const OFFER_RULES: Record<string, OfferRule> = {
  FLASH15: { percent: 15, categories: ['Blouse'] },
  FLASH300: { flat: 300, minOrder: 2999 },
  CAT10: { percent: 10, minOrder: 1499 },
  SAVE200: { flat: 200, minOrder: 2499 },
  FREESHIP: { freeDelivery: true },
};

export interface DesignOffer {
  offer: Offer;
  kind: 'percent' | 'flat' | 'delivery';
  /** % for 'percent', ₹ for 'flat', 0 for 'delivery'. */
  value: number;
  /** ₹ saved on this design (0 for free delivery). */
  saving: number;
  /** Flash offers only: epoch ms when it stops working. */
  endsAt?: number;
}

/** Offers that apply to this design right now, biggest saving first. Expired flash offers are dropped. */
export function offersFor(design: Design, offers: Offer[], now: number): DesignOffer[] {
  const out: DesignOffer[] = [];
  for (const offer of offers) {
    if (offer.expiresAt && offer.expiresAt <= now) continue;
    const rule = OFFER_RULES[offer.code.toUpperCase()];
    if (!rule) continue;
    if (rule.categories && !rule.categories.includes(design.category)) continue;
    if (rule.minOrder && design.price < rule.minOrder) continue;

    if (rule.percent) {
      out.push({ offer, kind: 'percent', value: rule.percent, saving: Math.round((design.price * rule.percent) / 100), endsAt: offer.expiresAt });
    } else if (rule.flat) {
      out.push({ offer, kind: 'flat', value: rule.flat, saving: Math.min(rule.flat, design.price), endsAt: offer.expiresAt });
    } else if (rule.freeDelivery) {
      out.push({ offer, kind: 'delivery', value: 0, saving: 0, endsAt: offer.expiresAt });
    }
  }
  return out.sort((a, b) => b.saving - a.saving);
}

/** Best single-code price drop (codes don't stack — the app applies one code at a time). */
export const bestSaving = (list: DesignOffer[]) => list.reduce((m, o) => Math.max(m, o.saving), 0);

/** "5h 12m", "1d 3h", "42m" */
export function formatRemaining(ms: number): string {
  const mins = Math.max(1, Math.floor(ms / 60000));
  const d = Math.floor(mins / 1440);
  const h = Math.floor((mins % 1440) / 60);
  const m = mins % 60;
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}