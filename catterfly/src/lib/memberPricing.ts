// LOCATION: src/lib/memberPricing.ts   (NEW FILE)
// Turns the customer's Membership level + redeemed vouchers into real checkout savings:
//   * member discount % on custom stitching orders (Bloom / Elysian — set by the Admin in membership rules)
//   * free delivery for Bloom & Elysian members, or when a "Free express delivery" voucher is applied
//   * redeemed reward vouchers (CFR-XXXXXX): ₹ off, or free delivery — marked as used after the order is paid
// Used by Checkout and QuickPay so both screens give identical numbers.
import { useCallback, useState } from 'react';
import { useMembership } from './membership';
import { useRewards, type RedemptionRecord } from '../contexts/RewardsContext';

export const isVoucherCode = (code: string) => /^CFR-/i.test(code.trim());

export function useMemberPricing(opts: { memberDiscountApplies?: boolean } = {}) {
  const { memberDiscountApplies = true } = opts;
  const m = useMembership();
  const { findVoucher, markUsed } = useRewards();
  const [voucher, setVoucher] = useState<RedemptionRecord | null>(null);

  const memberPercent = memberDiscountApplies ? m.tier.memberDiscountPercent : 0;
  const memberFraction = memberPercent / 100;
  const memberFreeDelivery = m.tierIdx >= 1;

  const applyVoucher = useCallback(
    (code: string): { ok: boolean; message: string } => {
      const res = findVoucher(code);
      if (!res.ok) return res;
      setVoucher(res.record);
      return { ok: true, message: `${res.record.title} applied.` };
    },
    [findVoucher],
  );

  const clearVoucher = useCallback(() => setVoucher(null), []);

  /** Call once the order has been paid. */
  const consumeVoucher = useCallback(() => {
    if (voucher) markUsed(voucher.id);
    setVoucher(null);
  }, [voucher, markUsed]);

  return {
    tierName: m.tier.name,
    memberPercent,
    memberFraction,
    voucher,
    voucherRupees: voucher?.kind === 'discount' ? voucher.valueRupees ?? 0 : 0,
    freeDelivery: memberFreeDelivery || voucher?.kind === 'delivery',
    applyVoucher,
    clearVoucher,
    consumeVoucher,
  };
}
