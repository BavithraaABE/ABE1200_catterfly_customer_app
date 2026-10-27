// LOCATION: src/pages/RepFeedback.tsx   (REPLACE the existing file)
// Route: '/rep-feedback/:id'   (id = the order id, e.g. CT20931)
import React, { useState } from 'react';
import { Check } from 'lucide-react-native';
import { View } from 'react-native';
import { Page } from '../components/layout';
import { RatingRow, RowDivider, StarRating, useRepFeedbackText } from '../components/RepFeedbackWidgets';
import { useOrders } from '../contexts/OrderContext';
import { useNavigate, useParams } from '../nav/router';
import { C, gld, ink, roy } from '../theme';
import { Button, Card, Field, Txt } from '../ui';

export default function RepFeedback() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { orders, submitRepFeedback } = useOrders();
  const s = useRepFeedbackText();
  const order = orders.find((o) => o.id === id);

  const [rating, setRating] = useState(0);
  const [behaviour, setBehaviour] = useState(0);
  const [measurement, setMeasurement] = useState(0);
  const [designHelp, setDesignHelp] = useState(0);
  const [liked, setLiked] = useState('');
  const [tried, setTried] = useState(false);
  const [done, setDone] = useState(false);

  const goBack = () => navigate(-1);

  if (!order) {
    return (
      <Page title={s.title} contentStyle={{ paddingHorizontal: 20, paddingTop: 40, alignItems: 'center' }}>
        <Txt style={{ fontSize: 14, color: ink(0.5), textAlign: 'center' }}>{s.notFound}</Txt>
        <Button style={{ marginTop: 16 }} onPress={() => navigate('/home', { replace: true })}>{s.back}</Button>
      </Page>
    );
  }

  // Already rated (or just submitted) -> thank-you view
  if (done || order.repFeedback) {
    const fb = order.repFeedback;
    return (
      <Page title={s.title} contentStyle={{ paddingHorizontal: 20, paddingTop: 60, alignItems: 'center' }}>
        <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: gld(0.15), alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
          <Check size={28} color={C.goldDark} />
        </View>
        <Txt display style={{ fontSize: 20, fontWeight: '600' }}>{s.thanks}</Txt>
        <Txt style={{ fontSize: 14, color: ink(0.5), marginTop: 8, textAlign: 'center', maxWidth: 280, lineHeight: 20 }}>{s.thanksDesc}</Txt>
        {fb && <View style={{ marginTop: 20 }}><StarRating value={fb.rating} readOnly /></View>}
        <Button fullWidth style={{ marginTop: 32 }} onPress={() => navigate('/home', { replace: true })}>{s.back}</Button>
      </Page>
    );
  }

  const submit = () => {
    setTried(true);
    if (rating < 1) return;
    // Only the overall rating is required; skipped rows are stored as undefined (not guessed).
    submitRepFeedback(order.id, {
      rating,
      behaviour: behaviour || undefined,
      measurement: measurement || undefined,
      designHelp: designHelp || undefined,
      liked: liked.trim() || undefined,
    });
    setDone(true);
  };

  return (
    <Page
      title={s.title}
      onBack={goBack}
      contentStyle={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: 24 }}
      bottom={<Button fullWidth onPress={submit}>{s.submit}</Button>}
    >
      <Txt display style={{ fontSize: 17, fontWeight: '600' }}>{s.heading}</Txt>
      <Txt style={{ fontSize: 12, color: ink(0.5), marginTop: 4, marginBottom: 20 }}>{s.sub}</Txt>

      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: roy(0.1), alignItems: 'center', justifyContent: 'center' }}>
          <Txt style={{ fontSize: 16, fontWeight: '700', color: C.royal }}>{(order.repName ?? 'R').charAt(0).toUpperCase()}</Txt>
        </View>
        <View style={{ flex: 1 }}>
          <Txt style={{ fontSize: 14, fontWeight: '600' }}>{order.repName ?? s.rep}</Txt>
          <Txt style={{ fontSize: 11, color: ink(0.5) }}>#{order.id} · {order.designName}</Txt>
        </View>
      </Card>

      <View style={{ alignItems: 'center', marginTop: 24 }}>
        <Txt style={{ fontSize: 11, fontWeight: '500', color: ink(0.6), textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10 }}>{s.overall}</Txt>
        <StarRating value={rating} onChange={setRating} size={38} />
        <Txt style={{ fontSize: 13, fontWeight: '600', color: C.goldDark, marginTop: 8, minHeight: 18 }}>{s.word[rating]}</Txt>
        {tried && rating < 1 && <Txt style={{ fontSize: 11, color: '#ef4444', marginTop: 4 }}>{s.pickRating}</Txt>}
      </View>

      <Txt style={{ fontSize: 11, color: ink(0.45), marginTop: 20, marginBottom: 6, textAlign: 'center' }}>{s.optional}</Txt>
      <View style={{ borderRadius: 16, borderWidth: 1, borderColor: roy(0.1), backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 6 }}>
        <RatingRow label={s.behaviour} value={behaviour} onChange={setBehaviour} />
        <RowDivider />
        <RatingRow label={s.measurement} value={measurement} onChange={setMeasurement} />
        <RowDivider />
        <RatingRow label={s.designHelp} value={designHelp} onChange={setDesignHelp} />
      </View>

      <Txt style={{ fontSize: 11, fontWeight: '500', color: ink(0.6), textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 24, marginBottom: 8 }}>{s.liked}</Txt>
      <Field
        value={liked}
        onChangeText={setLiked}
        placeholder={s.likedPh}
        multiline
        numberOfLines={3}
        maxLength={500}
        radius={16}
        style={{ minHeight: 84 }}
      />
    </Page>
  );
}