// LOCATION: src/pages/Referral.tsx   (REPLACE the existing file)
// Invite Friends / Refer & Earn: referral code + invite link (copy / WhatsApp / other apps), how it works with the
// Admin's live conditions, the friend's progress, rewards earned, and "have a friend's code?".
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Copy, Gift, Link2, MessageCircle, RefreshCw, Share2, Tag, Users } from 'lucide-react-native';
import { Page } from '../components/layout';
import { useReferral } from '../contexts/ReferralContext';
import { useLanguage } from '../contexts/LanguageContext';
import { buildShareMessage, copyText, shareViaSheet, shareViaWhatsApp } from '../lib/referralShare';
import { describeCondition, describeIssued, describeReward, shortName, type ReferralRecord } from '../lib/referral';
import { C, ink, roy } from '../theme';
import { Badge, Button, Card, Field, Sheen, Silk, Txt } from '../ui';

const DAY = 24 * 60 * 60 * 1000;
const fmt = (ms: number) => new Date(ms).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

function statusOf(r: ReferralRecord): { label: string; tone: 'gold' | 'royal' | 'blush' } {
  if (r.status === 'qualified') return r.referrerReward ? { label: 'Reward Earned', tone: 'gold' } : { label: 'Limit reached', tone: 'blush' };
  if (r.status === 'pending') return { label: 'Joined · reward pending', tone: 'royal' };
  if (r.status === 'expired') return { label: 'Expired', tone: 'blush' };
  return { label: 'Not eligible', tone: 'blush' };
}

function CopyChip({ value, label }: { value: string; label?: string }) {
  const { t } = useLanguage();
  const [done, setDone] = useState(false);
  return (
    <Pressable
      onPress={async () => {
        if (await copyText(value)) {
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        }
      }}
      hitSlop={8}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}
    >
      <Copy size={13} color={C.goldDark} />
      <Txt style={{ fontSize: 12, fontWeight: '600', color: C.goldDark }}>{done ? t('referralCopied') : label ?? t('referralCopy')}</Txt>
    </Pressable>
  );
}

export default function Referral() {
  const { t } = useLanguage();
  const { code, link, rules, referrals, referredBy, vouchers, pointsEarned, qualifiedCount, canAddCode, applyCode, refresh, refreshing } = useReferral();
  const [friendCode, setFriendCode] = useState('');
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [applying, setApplying] = useState(false);

  const message = buildShareMessage(code, link, rules.referee.type === 'points' && rules.referee.points === 0 ? undefined : describeReward(rules.referee));
  const submitCode = async () => {
    if (!friendCode.trim()) return;
    setApplying(true);
    const res = await applyCode(friendCode);
    setApplying(false);
    setMsg({ text: res.message, ok: res.ok });
    if (res.ok) setFriendCode('');
  };

  const q = rules.qualify;
  const progressDeadline = referredBy?.status === 'pending' ? referredBy.linkedAt + q.withinDays * DAY : 0;

  return (
    <Page
      title={t('referEarn')}
      right={
        <Pressable onPress={() => void refresh()} hitSlop={10} style={{ padding: 6, opacity: refreshing ? 0.4 : 1 }}>
          <RefreshCw size={16} color={C.royal} />
        </Pressable>
      }
      contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32 }}
    >
      {!rules.enabled && (
        <Card style={{ marginBottom: 16 }}>
          <Txt style={{ fontSize: 13, color: ink(0.7) }}>The referral programme is paused right now. Your code and earned rewards are safe.</Txt>
        </Card>
      )}

      {/* ---- code + link ---- */}
      <Silk style={{ borderRadius: 20, padding: 20, alignItems: 'center' }}>
        <Sheen />
        <Gift size={24} color={C.goldLight} />
        <Txt display style={{ color: '#fdf6ec', fontSize: 17, marginTop: 8, textAlign: 'center' }}>Invite friends, earn {describeReward(rules.referrer)}</Txt>
        <Txt style={{ color: 'rgba(253,246,236,0.65)', fontSize: 12, marginTop: 4, textAlign: 'center' }}>Your friend gets {describeReward(rules.referee)} too</Txt>

        <Txt style={{ alignSelf: 'flex-start', color: 'rgba(253,246,236,0.6)', fontSize: 11, marginTop: 16, marginBottom: 6 }}>Your referral code</Txt>
        <View style={{ alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.95)', paddingHorizontal: 16, paddingVertical: 10 }}>
          <Txt selectable style={{ color: C.royalDark, fontWeight: '700', letterSpacing: 2, fontSize: 14 }}>{code || '—'}</Txt>
          {!!code && <CopyChip value={code} />}
        </View>

        <Txt style={{ alignSelf: 'flex-start', color: 'rgba(253,246,236,0.6)', fontSize: 11, marginTop: 12, marginBottom: 6 }}>Your invitation link</Txt>
        <View style={{ alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.95)', paddingHorizontal: 16, paddingVertical: 10 }}>
          <Link2 size={14} color={C.royal} />
          <Txt numberOfLines={1} style={{ flex: 1, fontSize: 12, color: ink(0.7) }}>{link || '—'}</Txt>
          {!!link && <CopyChip value={link} />}
        </View>

        <View style={{ alignSelf: 'stretch', flexDirection: 'row', gap: 10, marginTop: 16 }}>
          <View style={{ flex: 1 }}>
            <Button fullWidth disabled={!code || !rules.enabled} onPress={() => void shareViaWhatsApp(message)}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <MessageCircle size={15} color={C.royalDark} />
                <Txt style={{ fontWeight: '600', fontSize: 14 }}>WhatsApp</Txt>
              </View>
            </Button>
          </View>
          <View style={{ flex: 1 }}>
            <Button fullWidth variant="outline" disabled={!code || !rules.enabled} onPress={() => void shareViaSheet(message)} color="#fdf6ec" borderColor="rgba(253,246,236,0.5)">
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Share2 size={15} color="#fdf6ec" />
                <Txt style={{ fontWeight: '500', fontSize: 14, color: '#fdf6ec' }}>More</Txt>
              </View>
            </Button>
          </View>
        </View>
      </Silk>

      {/* ---- stats ---- */}
      <View style={{ flexDirection: 'row', gap: 12, marginTop: 16 }}>
        <Card style={{ flex: 1, alignItems: 'center' }}>
          <Users size={16} color={C.goldDark} />
          <Txt style={{ fontSize: 18, fontWeight: '600', marginTop: 4 }}>{referrals.length}</Txt>
          <Txt style={{ fontSize: 11, color: ink(0.5), textAlign: 'center' }}>Friends joined</Txt>
        </Card>
        <Card style={{ flex: 1, alignItems: 'center' }}>
          <Gift size={16} color={C.goldDark} />
          <Txt style={{ fontSize: 18, fontWeight: '600', marginTop: 4 }}>{qualifiedCount}</Txt>
          <Txt style={{ fontSize: 11, color: ink(0.5), textAlign: 'center' }}>Rewards earned</Txt>
        </Card>
        <Card style={{ flex: 1, alignItems: 'center' }}>
          <Tag size={16} color={C.goldDark} />
          <Txt style={{ fontSize: 18, fontWeight: '600', marginTop: 4 }}>{pointsEarned}</Txt>
          <Txt style={{ fontSize: 11, color: ink(0.5), textAlign: 'center' }}>Points earned</Txt>
        </Card>
      </View>

      {/* ---- how it works ---- */}
      <Txt style={{ fontSize: 12, color: ink(0.5), marginTop: 24, marginBottom: 8 }}>How it works</Txt>
      <Card style={{ gap: 10 }}>
        {[
          'Share your code or invitation link with a friend.',
          'Your friend installs Catterfly and registers with your code.',
          describeCondition(rules),
          `You earn ${describeReward(rules.referrer)}. Rewards are added only after this is verified.`,
        ].map((s, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: roy(0.08), alignItems: 'center', justifyContent: 'center' }}>
              <Txt style={{ fontSize: 11, fontWeight: '700', color: C.royal }}>{i + 1}</Txt>
            </View>
            <Txt style={{ flex: 1, fontSize: 13, color: ink(0.75), lineHeight: 19 }}>{s}</Txt>
          </View>
        ))}
      </Card>

      {/* ---- the referral that brought me in ---- */}
      {referredBy && (
        <>
          <Txt style={{ fontSize: 12, color: ink(0.5), marginTop: 24, marginBottom: 8 }}>You joined with a friend's code</Txt>
          <Card style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Txt style={{ fontSize: 14, fontWeight: '600', letterSpacing: 1 }}>{referredBy.referrerCode}</Txt>
              <Badge tone={referredBy.status === 'qualified' ? 'gold' : referredBy.status === 'pending' ? 'royal' : 'blush'}>
                {referredBy.status === 'qualified' ? 'Reward credited' : referredBy.status === 'pending' ? 'Reward pending' : referredBy.status === 'expired' ? 'Expired' : 'Not eligible'}
              </Badge>
            </View>
            {referredBy.status === 'pending' && (
              <Txt style={{ fontSize: 12, color: ink(0.6), lineHeight: 18 }}>
                {`${describeCondition(rules, 'you')} Your reward: ${describeReward(rules.referee)}. Offer valid until ${fmt(progressDeadline)}.`}
              </Txt>
            )}
            {referredBy.status === 'qualified' && referredBy.refereeReward && (
              <Txt style={{ fontSize: 12, color: ink(0.6) }}>You earned {describeIssued(referredBy.refereeReward)}.</Txt>
            )}
            {referredBy.status === 'expired' && <Txt style={{ fontSize: 12, color: ink(0.6) }}>The time to qualify for this referral has passed.</Txt>}
            {referredBy.status === 'rejected' && !!referredBy.rejectReason && <Txt style={{ fontSize: 12, color: ink(0.6) }}>{referredBy.rejectReason}</Txt>}
          </Card>
        </>
      )}

      {/* ---- have a friend's code? ---- */}
      {canAddCode && (
        <>
          <Txt style={{ fontSize: 12, color: ink(0.5), marginTop: 24, marginBottom: 8 }}>Have a friend's referral code?</Txt>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Field value={friendCode} onChangeText={(v) => setFriendCode(v.toUpperCase())} placeholder="e.g. CF483920K" autoCapitalize="characters" autoCorrect={false} />
            </View>
            <Button disabled={applying || !friendCode.trim()} onPress={submitCode}>{applying ? '…' : 'Apply'}</Button>
          </View>
          {msg && <Txt style={{ fontSize: 12, marginTop: 6, color: msg.ok ? C.emerald : C.red }}>{msg.text}</Txt>}
          <Txt style={{ fontSize: 11, color: ink(0.45), marginTop: 6 }}>Codes can be added within {rules.limits.linkWindowDays} days of joining.</Txt>
        </>
      )}

      {/* ---- friends I referred ---- */}
      <Txt style={{ fontSize: 12, color: ink(0.5), marginTop: 24, marginBottom: 8 }}>{t('referralHistory')}</Txt>
      <View style={{ gap: 8 }}>
        {referrals.length === 0 && (
          <Card>
            <Txt style={{ fontSize: 13, color: ink(0.55) }}>No friends have joined with your code yet. Share it to get started.</Txt>
          </Card>
        )}
        {referrals.map((r) => {
          const st = statusOf(r);
          return (
            <Card key={r.id} style={{ gap: 6 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Txt style={{ fontSize: 14 }}>{shortName(r.refereeName)}</Txt>
                <Badge tone={st.tone}>{st.label}</Badge>
              </View>
              <Txt style={{ fontSize: 11, color: ink(0.5) }}>
                Joined {fmt(r.linkedAt)}
                {r.status === 'qualified' && r.referrerReward ? ` · You earned ${describeIssued(r.referrerReward)}` : ''}
                {r.status === 'pending' ? ` · must qualify by ${fmt(r.linkedAt + q.withinDays * DAY)}` : ''}
              </Txt>
            </Card>
          );
        })}
      </View>

      {/* ---- vouchers / gift cards ---- */}
      {vouchers.length > 0 && (
        <>
          <Txt style={{ fontSize: 12, color: ink(0.5), marginTop: 24, marginBottom: 8 }}>Your referral vouchers & gift cards</Txt>
          <View style={{ gap: 8 }}>
            {vouchers.map((v) => (
              <Card key={v.id} style={{ gap: 6, opacity: v.expired ? 0.55 : 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Txt style={{ fontSize: 14, fontWeight: '600' }}>{v.type === 'giftcard' ? `₹${v.valueRupees} gift card` : `₹${v.valueRupees} off`}</Txt>
                  {v.expired ? <Badge tone="blush">Expired</Badge> : <CopyChip value={v.code} label={v.code} />}
                </View>
                <Txt style={{ fontSize: 11, color: ink(0.5) }}>
                  {v.expired ? 'Expired' : 'Valid until'} {fmt(v.validUntil)} · up to {rules.redemption.maxPercentOfOrder}% of an order
                  {rules.redemption.maxValuePerOrder > 0 ? ` (max ₹${rules.redemption.maxValuePerOrder})` : ''}, orders of ₹{rules.redemption.minOrderValue}+
                </Txt>
              </Card>
            ))}
          </View>
        </>
      )}

      <Txt style={{ fontSize: 10.5, color: ink(0.4), marginTop: 24, lineHeight: 16 }}>
        Rewards are credited only after the qualifying step above is completed and verified — opening or sharing a link does not earn a reward.
        {rules.limits.maxReferralsPerCustomer > 0 ? ` Up to ${rules.limits.maxReferralsPerCustomer} referrals per customer` : ''}
        {rules.limits.maxRewardedPerMonth > 0 ? `, up to ${rules.limits.maxRewardedPerMonth} rewards a month.` : '.'} Self-referrals are not eligible.
      </Txt>
    </Page>
  );
}