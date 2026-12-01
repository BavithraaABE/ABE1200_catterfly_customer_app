// LOCATION: src/pages/RewardsCoupons.tsx
// Customer rewards dashboard: membership points, coupon states, referral credits and voucher terms.
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Gift, TicketPercent, Users, CreditCard, Clock3, Sparkles } from 'lucide-react-native';
import { Page } from '../components/layout';
import { useOffers } from '../contexts/OffersContext';
import { useRewards } from '../contexts/RewardsContext';
import { useReferral } from '../contexts/ReferralContext';
import { useMembership } from '../lib/membership';
import { C, ink, roy } from '../theme';
import { Badge, Card, Silk, Sheen, Txt } from '../ui';

type Tab = 'available' | 'used' | 'expired';
const dateText = (value?: number) => value ? new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'See offer terms';

export default function RewardsCoupons() {
  const { offers } = useOffers();
  const { redemptions } = useRewards();
  const { vouchers } = useReferral();
  const membership = useMembership();
  const [tab, setTab] = useState<Tab>('available');

  const now = Date.now();
  const issued = redemptions.map((r) => ({
    id: r.id, title: r.title, code: r.code, detail: r.detail, validUntil: r.validUntil,
    used: !!r.usedAt, expired: r.validUntil <= now, points: r.points,
  }));
  const referralItems = vouchers.map((v) => ({
    id: v.id, title: v.type === 'giftcard' ? `₹${v.valueRupees} Gift Card` : `₹${v.valueRupees} Referral Voucher`,
    code: v.code, detail: 'Referral reward voucher. Check the qualifying referral terms in Refer & Earn.',
    validUntil: v.validUntil, used: false, expired: v.expired, points: 0,
  }));
  const offerItems = offers.map((o) => ({
    id: o.id, title: o.title, code: o.code, detail: o.description,
    validUntil: o.expiresAt, used: false,
    expired: !!o.expiresAt && o.expiresAt <= now, points: 0,
  }));
  const all = [...issued, ...referralItems, ...offerItems];
  const filtered = all.filter((x) => tab === 'available' ? !x.used && !x.expired : tab === 'used' ? x.used : x.expired);
  const referralCredits = membership.breakdown.referrals;
  const availableCount = all.filter((x) => !x.used && !x.expired).length;
  const usedCount = all.filter((x) => x.used).length;
  const expiredCount = all.filter((x) => x.expired).length;

  const Stat = ({ label, value, icon: Icon }: { label: string; value: string | number; icon: any }) => (
    <Card style={{ flex: 1, minWidth: '46%', gap: 6 }}>
      <Icon size={17} color={C.goldDark} />
      <Txt display style={{ fontSize: 21, fontWeight: '700' }}>{value}</Txt>
      <Txt style={{ fontSize: 11, color: ink(0.55) }}>{label}</Txt>
    </Card>
  );

  return (
    <Page title="Rewards & Coupons" contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 36 }}>
      <Silk style={{ borderRadius: 22, padding: 20, overflow: 'hidden', marginBottom: 16 }}>
        <Sheen />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
          <Sparkles size={19} color={C.goldLight} />
          <Txt style={{ color: '#fdf6ec', fontSize: 12, letterSpacing: 1 }}>YOUR CATTERFLY REWARDS</Txt>
        </View>
        <Txt display style={{ color: '#fff8ed', fontSize: 34, fontWeight: '700', marginTop: 12 }}>{membership.pointsBalance.toLocaleString('en-IN')}</Txt>
        <Txt style={{ color: 'rgba(255,248,237,0.72)', fontSize: 12 }}>Available reward points</Txt>
        <View style={{ height: 1, backgroundColor: 'rgba(255,255,255,0.2)', marginVertical: 16 }} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <View><Txt style={{ color: 'rgba(255,248,237,0.65)', fontSize: 10 }}>EARNED</Txt><Txt style={{ color: '#fff', fontWeight: '700', fontSize: 17 }}>{membership.pointsEarned.toLocaleString('en-IN')}</Txt></View>
          <View><Txt style={{ color: 'rgba(255,248,237,0.65)', fontSize: 10 }}>REDEEMED</Txt><Txt style={{ color: '#fff', fontWeight: '700', fontSize: 17 }}>{membership.pointsRedeemed.toLocaleString('en-IN')}</Txt></View>
          <View><Txt style={{ color: 'rgba(255,248,237,0.65)', fontSize: 10 }}>EXPIRED</Txt><Txt style={{ color: '#fff', fontWeight: '700', fontSize: 17 }}>{membership.pointsExpired.toLocaleString('en-IN')}</Txt></View>
        </View>
      </Silk>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Stat label="Available coupons" value={availableCount} icon={TicketPercent} />
        <Stat label="Used coupons" value={usedCount} icon={Clock3} />
        <Stat label="Expired coupons" value={expiredCount} icon={Gift} />
        <Stat label="Referral credits (points)" value={referralCredits.toLocaleString('en-IN')} icon={Users} />
      </View>

      <View style={{ marginTop: 22, marginBottom: 10 }}>
        <Txt display style={{ fontSize: 19, fontWeight: '600' }}>Your coupons</Txt>
        <Txt style={{ color: ink(0.5), fontSize: 12, marginTop: 3 }}>Check each coupon's code, conditions and validity before checkout.</Txt>
      </View>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
        {(['available', 'used', 'expired'] as Tab[]).map((item) => (
          <Pressable key={item} onPress={() => setTab(item)} style={{ flex: 1, borderRadius: 999, paddingVertical: 10, alignItems: 'center', backgroundColor: tab === item ? C.royal : '#fff', borderWidth: 1, borderColor: tab === item ? C.royal : 'rgba(169,124,63,0.25)' }}>
            <Txt style={{ color: tab === item ? '#fff' : C.royal, fontSize: 12, fontWeight: '600', textTransform: 'capitalize' }}>{item}</Txt>
          </Pressable>
        ))}
      </View>
      {filtered.length === 0 ? (
        <Card><Txt style={{ color: ink(0.6), fontSize: 13 }}>No {tab} coupons right now. New rewards and offers will appear here.</Txt></Card>
      ) : filtered.map((item) => (
        <Card key={`${item.id}-${item.code}`} style={{ marginBottom: 10, gap: 8, opacity: item.expired ? 0.65 : 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Txt style={{ fontWeight: '700', fontSize: 14, flex: 1 }}>{item.title}</Txt>
            <Badge tone={item.expired ? 'blush' : item.used ? 'royal' : 'gold'}>{item.expired ? 'Expired' : item.used ? 'Used' : 'Available'}</Badge>
          </View>
          <Txt style={{ color: ink(0.6), fontSize: 12 }}>{item.detail}</Txt>
          <View style={{ backgroundColor: roy(0.06), borderRadius: 10, padding: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Txt mono style={{ letterSpacing: 1.5, fontWeight: '700', color: C.royal }}>{item.code}</Txt>
            <Txt style={{ fontSize: 11, color: ink(0.55) }}>{item.points ? `${item.points} pts redeemed` : 'Offer code'}</Txt>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Clock3 size={13} color={C.goldDark} />
            <Txt style={{ fontSize: 11, color: ink(0.55) }}>Valid until: {dateText(item.validUntil)}</Txt>
          </View>
          <Txt style={{ fontSize: 11, color: ink(0.55), lineHeight: 16 }}>Terms: {item.detail}. Subject to minimum order value, product eligibility and campaign limits configured for this offer. One coupon per eligible order unless the offer states otherwise.</Txt>
        </Card>
      ))}

      <View style={{ marginTop: 16, marginBottom: 10 }}>
        <Txt display style={{ fontSize: 19, fontWeight: '600' }}>Referral & gift credits</Txt>
      </View>
      <Card style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Users size={18} color={C.goldDark} />
          <View style={{ flex: 1 }}>
            <Txt style={{ fontWeight: '600' }}>Referral credits</Txt>
            <Txt style={{ color: ink(0.55), fontSize: 11 }}>Points earned from successful referrals</Txt>
          </View>
          <Txt style={{ fontSize: 17, fontWeight: '700' }}>{referralCredits.toLocaleString('en-IN')} pts</Txt>
        </View>
        <View style={{ height: 1, backgroundColor: 'rgba(169,124,63,0.18)' }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <CreditCard size={18} color={C.goldDark} />
          <View style={{ flex: 1 }}>
            <Txt style={{ fontWeight: '600' }}>Gift cards</Txt>
            <Txt style={{ color: ink(0.55), fontSize: 11 }}>Gift cards issued to your account appear in your referral vouchers.</Txt>
          </View>
          <Badge tone="royal">If issued</Badge>
        </View>
      </Card>
    </Page>
  );
}
