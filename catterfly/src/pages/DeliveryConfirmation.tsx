// LOCATION: src/pages/DeliveryConfirmation.tsx   (REPLACE the existing file)
import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react-native';
import { View } from 'react-native';
import { RatingRow, RowDivider } from '../components/RepFeedbackWidgets';
import { useOrders } from '../contexts/OrderContext';
import { Page } from '../components/layout';
import { useDelivery } from '../contexts/DeliveryContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useNavigate, useParams } from '../nav/router';
import { C, ink, roy } from '../theme';
import { Button, Card, Field, Silk, Txt } from '../ui';

const TEXT = {
  en: {
    deliveryTitle: 'Delivery Feedback',
    deliverySub: 'How was the delivery of your order?',
    experience: 'Delivery experience',
    punctuality: 'Punctuality',
    behaviour: 'Behaviour',
    deliveryComment: 'Any comment about the delivery? (optional)',
    tailorTitle: 'Tailoring Feedback',
    tailorSub: 'Shared with the tailor who crafted your piece.',
    fit: 'Fit & comfort',
    stitching: 'Stitching quality',
    finishing: 'Finishing',
    designMatch: 'Design accuracy',
    tailorComment: 'Any remarks for our tailor? (optional)',
    optional: 'All questions are optional — rate only what you like.',
    submit: 'Submit Feedback',
    rateOne: 'Give at least one rating or comment to submit',
  },
  ta: {
    deliveryTitle: 'டெலிவரி கருத்து',
    deliverySub: 'உங்கள் ஆர்டரின் டெலிவரி எப்படி இருந்தது?',
    experience: 'டெலிவரி அனுபவம்',
    punctuality: 'நேரம் தவறாமை',
    behaviour: 'நடத்தை',
    deliveryComment: 'டெலிவரி பற்றி ஏதேனும் கருத்து? (விருப்பத்தேர்வு)',
    tailorTitle: 'தையல் கருத்து',
    tailorSub: 'ஆடையைத் தைத்த தையல்காரருடன் பகிரப்படும்.',
    fit: 'பொருத்தம் மற்றும் வசதி',
    stitching: 'தையல் தரம்',
    finishing: 'நேர்த்தி',
    designMatch: 'டிசைன் துல்லியம்',
    tailorComment: 'தையல்காரருக்கு ஏதேனும் கருத்து? (விருப்பத்தேர்வு)',
    optional: 'அனைத்து கேள்விகளும் விருப்பத்தேர்வு — பிடித்ததை மட்டும் மதிப்பிடுங்கள்.',
    submit: 'கருத்தை சமர்ப்பிக்கவும்',
    rateOne: 'சமர்ப்பிக்க குறைந்தது ஒரு மதிப்பீடு அல்லது கருத்து அளிக்கவும்',
  },
} as const;

/** Average of the ratings that were actually given (skipped rows are 0); undefined if none. */
const avgGiven = (xs: number[]) => {
  const given = xs.filter((v) => v > 0);
  return given.length ? Math.round((given.reduce((a, b) => a + b, 0) / given.length) * 10) / 10 : undefined;
};
const opt = (v: number) => v || undefined; // 0 (skipped) -> undefined

export default function DeliveryConfirmation() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { otpVerified, verifyOtp, submitFeedback, submitted } = useDelivery();
  const { submitDeliveryFeedback } = useOrders();
  const { t, language } = useLanguage();
  const x = TEXT[language as 'en' | 'ta'] ?? TEXT.en;
  const [agent, setAgent] = useState({ experience: 0, punctuality: 0, behaviour: 0 });
  const [agentComment, setAgentComment] = useState('');
  const [tailor, setTailor] = useState({ fit: 0, stitching: 0, finishing: 0, designMatch: 0 });
  const [tailorComment, setTailorComment] = useState('');
  // Nothing is forced: the customer can answer as much or as little as they like, but not submit a blank form.
  const canSubmit = [...Object.values(agent), ...Object.values(tailor)].some((v) => v > 0) || !!agentComment.trim() || !!tailorComment.trim();

  const handleSubmit = () => {
    if (!canSubmit) return;
    submitDeliveryFeedback(id ?? '', {
      agent: {
        experience: opt(agent.experience), punctuality: opt(agent.punctuality), behaviour: opt(agent.behaviour),
        overall: avgGiven(Object.values(agent)), comment: agentComment.trim() || undefined,
      },
      tailor: {
        fit: opt(tailor.fit), stitching: opt(tailor.stitching), finishing: opt(tailor.finishing), designMatch: opt(tailor.designMatch),
        overall: avgGiven(Object.values(tailor)), comment: tailorComment.trim() || undefined,
      },
    });
    submitFeedback();
  };
  const [otp, setOtp] = useState('');

  if (submitted) {
    return (
      <Silk style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 }}>
        <ShieldCheck size={40} color={C.goldLight} />
        <Txt display style={{ color: '#fdf6ec', fontSize: 20, fontWeight: '600', marginTop: 16, textAlign: 'center' }}>{t('deliveryThankYou')}</Txt>
        <Txt style={{ color: 'rgba(253,246,236,0.6)', fontSize: 14, marginTop: 8, textAlign: 'center' }}>{t('deliveryFeedbackHelps')}</Txt>
        <Button style={{ marginTop: 32 }} onPress={() => navigate('/orders', { reset: true })}>{t('deliveryBackToOrders')}</Button>
      </Silk>
    );
  }

  return (
    <Page title={t('deliveryConfirmationTitle')} contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32 }}>
      <Txt style={{ fontSize: 12, color: roy(0.5) }}>{t('deliveryOrderHash')}{id}</Txt>
      {!otpVerified ? (
        <>
          <Txt display style={{ fontSize: 17, fontWeight: '600', marginTop: 16 }}>{t('deliveryEnterOtp')}</Txt>
          <Txt style={{ fontSize: 14, color: roy(0.5), marginTop: 4 }}>{t('deliveryOtpInstruction')}</Txt>
          <Field
            value={otp}
            onChangeText={(v) => setOtp(v.replace(/\D/g, '').slice(0, 4))}
            placeholder="• • • •"
            keyboardType="number-pad"
            maxLength={4}
            style={{ marginTop: 20, textAlign: 'center', letterSpacing: 14, fontSize: 18, borderRadius: 999 }}
          />
          <Button fullWidth style={{ marginTop: 20 }} disabled={otp.length !== 4} onPress={() => verifyOtp(otp)}>{t('deliveryVerify')}</Button>
        </>
      ) : (
        <>
          <Txt style={{ fontSize: 12, color: ink(0.5), marginTop: 12, textAlign: 'center' }}>{x.optional}</Txt>

          {/* 1. Delivery feedback */}
          <Card style={{ marginTop: 16 }}>
            <Txt display style={{ fontSize: 17, fontWeight: '600' }}>{x.deliveryTitle}</Txt>
            <Txt style={{ fontSize: 12, color: ink(0.55), marginTop: 2, marginBottom: 6 }}>{x.deliverySub}</Txt>
            <RatingRow label={x.experience} value={agent.experience} onChange={(n) => setAgent((p) => ({ ...p, experience: n }))} />
            <RowDivider />
            <RatingRow label={x.punctuality} value={agent.punctuality} onChange={(n) => setAgent((p) => ({ ...p, punctuality: n }))} />
            <RowDivider />
            <RatingRow label={x.behaviour} value={agent.behaviour} onChange={(n) => setAgent((p) => ({ ...p, behaviour: n }))} />
            <Field value={agentComment} onChangeText={setAgentComment} placeholder={x.deliveryComment} multiline numberOfLines={2} style={{ marginTop: 12, minHeight: 64 }} />
          </Card>

          {/* 2. Tailoring feedback (kept separate from delivery) */}
          <Card style={{ marginTop: 16 }}>
            <Txt display style={{ fontSize: 17, fontWeight: '600' }}>{x.tailorTitle}</Txt>
            <Txt style={{ fontSize: 12, color: ink(0.55), marginTop: 2, marginBottom: 6 }}>{x.tailorSub}</Txt>
            <RatingRow label={x.fit} value={tailor.fit} onChange={(n) => setTailor((p) => ({ ...p, fit: n }))} />
            <RowDivider />
            <RatingRow label={x.stitching} value={tailor.stitching} onChange={(n) => setTailor((p) => ({ ...p, stitching: n }))} />
            <RowDivider />
            <RatingRow label={x.finishing} value={tailor.finishing} onChange={(n) => setTailor((p) => ({ ...p, finishing: n }))} />
            <RowDivider />
            <RatingRow label={x.designMatch} value={tailor.designMatch} onChange={(n) => setTailor((p) => ({ ...p, designMatch: n }))} />
            <Field value={tailorComment} onChangeText={setTailorComment} placeholder={x.tailorComment} multiline numberOfLines={2} style={{ marginTop: 12, minHeight: 64 }} />
          </Card>

          {!canSubmit && <Txt style={{ fontSize: 12, color: ink(0.5), textAlign: 'center', marginTop: 16 }}>{x.rateOne}</Txt>}
          <Button fullWidth style={{ marginTop: canSubmit ? 20 : 8 }} disabled={!canSubmit} onPress={handleSubmit}>{x.submit}</Button>
        </>
      )}
    </Page>
  );
}