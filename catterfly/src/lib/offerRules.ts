// LOCATION: src/lib/offerRules.ts   (NEW FILE)
// CHANGE (criterion 20 · Admin offers): setOfferRules() — OffersContext loads the offer values Admin published; OFFER_RULES below is only the DEV demo set.
// What each promo code is actually worth, so Checkout can show "Save ₹300" on every offer BEFORE it is tapped,
// lock offers the order is too small for ("Add ₹500 more to unlock"), and reduce the total by the right amount.
//
// The offers themselves (title, description, code, flash expiry) still come from contexts/OffersContext.tsx.
// This file only adds the VALUE of each code. When your backend sends real offers, send these same three fields
// (kind / value / minOrder) with each offer and replace OFFER_RULES with them.
// A code that is not listed here behaves like it did before: flat 10% off, no minimum.

export type OfferKind = 'percent' | 'flat' | 'freeship';

export interface OfferRule {
  code: string;
  kind: OfferKind;
  /** percent: 15 = 15% · flat: rupees off · freeship: ignored */
  value: number;
  /** smallest order amount (₹, before discounts) the offer works on */
  minOrder: number;
  /** only for designs whose category contains this word, e.g. 'blouse' */
  categoryWord?: string;
}

// Built-in rules for the DEV demo offers. When the app is connected to the Admin app, OffersContext replaces ALL of these with the
// rules Admin published (setOfferRules below), so a code Admin has not published can never discount an order.
const OFFER_RULES: Record<string, OfferRule> = {
  FLASH15: { code: 'FLASH15', kind: 'percent', value: 15, minOrder: 0, categoryWord: 'blouse' },
  FLASH300: { code: 'FLASH300', kind: 'flat', value: 300, minOrder: 2999 },
  CAT10: { code: 'CAT10', kind: 'percent', value: 10, minOrder: 1499 },
  SAVE200: { code: 'SAVE200', kind: 'flat', value: 200, minOrder: 2499 },
  FREESHIP: { code: 'FREESHIP', kind: 'freeship', value: 0, minOrder: 0 },
};

const FALLBACK = (code: string): OfferRule => ({ code, kind: 'percent', value: 10, minOrder: 0 });

/** Replaces every rule with the list Admin published (used by OffersContext). */
export function setOfferRules(rules: OfferRule[]): void {
  for (const k of Object.keys(OFFER_RULES)) delete OFFER_RULES[k];
  for (const r of rules) OFFER_RULES[r.code.trim().toUpperCase()] = { ...r, code: r.code.trim().toUpperCase() };
  LIVE_RULES = true;
}
let LIVE_RULES = false;

/** After Admin rules are loaded an unknown code is worth NOTHING (it is never given the old "10% off" fallback). */
const NO_VALUE = (code: string): OfferRule => ({ code, kind: 'flat', value: 0, minOrder: Number.MAX_SAFE_INTEGER });

export const offerRule = (code: string): OfferRule => {
  const c = code.trim().toUpperCase();
  return OFFER_RULES[c] ?? (LIVE_RULES ? NO_VALUE(c) : FALLBACK(c));
};

export interface OfferBenefit {
  eligible: boolean;
  /** why it is locked: 'min' = order too small, 'category' = not for this garment */
  lockedBy?: 'min' | 'category';
  /** extra rupees needed to unlock (only when lockedBy = 'min') */
  shortBy: number;
  /** fraction of the order amount, e.g. 0.15 */
  percent: number;
  /** flat rupees off */
  flat: number;
  freeShip: boolean;
  /** rupees this offer takes off an order of `amount` (0 for free delivery) */
  saving: number;
}

/** What `code` gives on an order of `amount` rupees for a design of `category`. */
export function offerBenefit(code: string, amount: number, category?: string): OfferBenefit {
  const r = offerRule(code);
  const none = { percent: 0, flat: 0, freeShip: false, saving: 0 };
  if (r.categoryWord && !String(category ?? '').toLowerCase().includes(r.categoryWord)) {
    return { eligible: false, lockedBy: 'category', shortBy: 0, ...none };
  }
  if (amount < r.minOrder) {
    return { eligible: false, lockedBy: 'min', shortBy: r.minOrder - amount, ...none };
  }
  if (r.kind === 'percent') {
    const percent = r.value / 100;
    return { eligible: true, shortBy: 0, percent, flat: 0, freeShip: false, saving: Math.round(amount * percent) };
  }
  if (r.kind === 'flat') {
    const flat = Math.min(r.value, amount);
    return { eligible: true, shortBy: 0, percent: 0, flat, freeShip: false, saving: flat };
  }
  return { eligible: true, shortBy: 0, percent: 0, flat: 0, freeShip: true, saving: 0 };
}