// LOCATION: src/pages/OrderTracking.tsx   (REPLACE the existing file)
// CHANGE: material-only orders show Confirmed -> Ready for Delivery -> Out for Delivery -> Delivered (no tailoring steps).
import React, { useState } from 'react';
import { BadgeCheck, Check, ChevronDown, ChevronUp, ClipboardCheck, Heart, PackageCheck, Ruler, Scissors, Shirt, Truck, Home } from 'lucide-react-native';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { Page } from '../components/layout';
import { PayNowBanner } from '../components/PayNowBanner'; // NEW (Quick-Pay)
import { ReviewBlock } from '../components/OrderReviewSheet'; // NEW (ratings & reviews)
import { useOrders, STAGES, MATERIAL_ONLY_STAGES } from '../contexts/OrderContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useNavigate, useParams } from '../nav/router';
import { designs } from '../data/designs';
import { resolveCatalogImage } from '../lib/catalogImages';
import { EVENT_STAGES, useStageText } from '../lib/orderStages';
import { C, ink, roy } from '../theme';
import { Button, Card, Txt } from '../ui';

// one icon per step, in the same order as STAGES
const STAGE_ICONS = [ClipboardCheck, Ruler, Scissors, Shirt, BadgeCheck, PackageCheck, Truck, Home];

export default function OrderTracking() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { orders, advanceStage } = useOrders();
  const { t } = useLanguage();
  const [showDetails, setShowDetails] = useState(false);
  const st = useStageText();
  const order = orders.find((o) => o.id === id) ?? orders[0];
  const tr = (key: string, fallback: string) => {
    const v = t(key as any);
    return !v || v === key ? fallback : v;
  };
  if (!order) return null;

  const matchedDesign = designs.find((d) => d.name === order.designName);
  const orderImage = matchedDesign?.images ? resolveCatalogImage(matchedDesign.images.full) : undefined;
  // material-only orders show a short delivery journey (no measurement / stitching steps)
  const stages = order.materialOnly ? STAGES.filter((s) => MATERIAL_ONLY_STAGES.includes(s)) : STAGES;
  const currentIdx = stages.indexOf(order.stage);
  const n = stages.length;

  const detailRows: { label: string; value: string }[] = [
    { label: t('orderTrackingOrderId'), value: `#${order.id}` },
    { label: tr('orderDetailDesign', 'Design'), value: order.designName },
    { label: tr('orderDetailCategory', 'Category'), value: order.category },
    { label: tr('orderDetailAmount', 'Amount'), value: `₹${order.amount.toLocaleString('en-IN')}` },
    ...(order.placedOn ? [{ label: tr('orderDetailPlacedOn', 'Placed on'), value: order.placedOn }] : []),
    { label: t('orderTrackingExpectedDelivery').replace(/:$/, ''), value: order.expectedDelivery || t('orderTrackingDefaultDelivery') },
    ...(order.paymentStatus ? [{ label: tr('orderDetailPayment', 'Payment'), value: String(order.paymentStatus) }] : []),
    ...(order.paymentMethod ? [{ label: tr('orderDetailPaidVia', 'Paid via'), value: order.paymentMethod }] : []),
    ...(order.paidOn ? [{ label: tr('orderDetailPaidOn', 'Paid on'), value: order.paidOn }] : []),
    ...(order.repName ? [{ label: tr('orderDetailRep', 'Representative'), value: order.repName }] : []),
    ...(order.details ?? []),
  ];

  const suggestions = matchedDesign
    ? designs.filter((d) => d.category === matchedDesign.category && d.id !== matchedDesign.id).slice(0, 3)
    : designs.slice(0, 3);

  return (
    <Page title={t('orderTrackingTitle')} contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32 }}>
      {/* NEW (Quick-Pay): shows only if THIS order is still unpaid */}
      <PayNowBanner orderId={order.id} style={{ marginBottom: 16 }} />

      {/* Current status + progress */}
      <Card style={{ gap: 6 }}>
        <Txt style={{ fontSize: 10, letterSpacing: 1, textTransform: 'uppercase', color: C.goldDark, fontWeight: '700' }}>{st.ui('current')}</Txt>
        <Txt display style={{ fontSize: 20, fontWeight: '600', color: C.royalDark }}>{st.label(order.stage)}</Txt>
        <Txt style={{ fontSize: 13, color: ink(0.6), lineHeight: 19 }}>{st.desc(order.stage)}</Txt>
        <View style={{ height: 6, borderRadius: 3, backgroundColor: roy(0.1), marginTop: 8, overflow: 'hidden' }}>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: C.royal, width: `${((Math.max(currentIdx, 0) + 1) / n) * 100}%` }} />
        </View>
        <Txt style={{ fontSize: 11, color: ink(0.45) }}>{st.ui('step', { n: Math.max(currentIdx, 0) + 1, total: n })}</Txt>
      </Card>

      {/* Production journey */}
      <Txt style={{ fontSize: 14, fontWeight: '600', marginTop: 24, marginBottom: 14 }}>{st.ui('journey')}</Txt>
      <View>
        {stages.map((stage, i) => {
          const isEvent = EVENT_STAGES.includes(stage);
          const isCurrent = i === currentIdx;
          const done = i < currentIdx || (isCurrent && isEvent); // tick
          const active = isCurrent && !isEvent; // in progress
          const reached = i <= currentIdx;
          const Icon = STAGE_ICONS[STAGES.indexOf(stage)] ?? ClipboardCheck;
          const date = order.stageDates?.[stage] ?? (stage === 'Confirmed' ? order.placedOn : undefined);
          const last = i === n - 1;
          return (
            <View key={stage} style={{ flexDirection: 'row', gap: 14 }}>
              <View style={{ alignItems: 'center', width: 36 }}>
                <View
                  style={{
                    width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center',
                    backgroundColor: done ? C.emerald : active ? C.royal : roy(0.08),
                    borderWidth: active ? 3 : 0, borderColor: roy(0.25),
                  }}
                >
                  {done ? <Check size={17} color="#fff" strokeWidth={3} /> : <Icon size={16} color={active ? C.goldLight : ink(0.3)} />}
                </View>
                {!last && <View style={{ flex: 1, width: 2, minHeight: 28, backgroundColor: i < currentIdx ? C.emerald : roy(0.12), marginVertical: 2 }} />}
              </View>
              <View style={{ flex: 1, paddingBottom: last ? 0 : 18, paddingTop: 6 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <Txt style={{ fontSize: 14, fontWeight: reached ? '700' : '500', color: reached ? C.royalDark : ink(0.4), flexShrink: 1 }}>{st.label(stage)}</Txt>
                  {active && (
                    <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: roy(0.1) }}>
                      <Txt style={{ fontSize: 10, fontWeight: '700', color: C.royal }}>{st.ui('now')}</Txt>
                    </View>
                  )}
                </View>
                {reached && <Txt style={{ fontSize: 12, color: ink(0.55), marginTop: 2, lineHeight: 17 }}>{st.desc(stage)}</Txt>}
                {reached && date ? <Txt style={{ fontSize: 11, color: ink(0.4), marginTop: 2 }}>{date}</Txt> : null}
              </View>
            </View>
          );
        })}
      </View>

      <Card style={{ flexDirection: 'row', gap: 12, marginTop: 24 }}>
        {orderImage ? (
          <Image source={orderImage} style={{ width: 80, height: 96, borderRadius: 12 }} resizeMode="cover" />
        ) : (
          <View style={{ width: 80, height: 96, borderRadius: 12, backgroundColor: roy(0.1) }} />
        )}
        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
            <Txt style={{ fontSize: 11, color: ink(0.5) }}>{t('orderTrackingOrderId')} <Txt style={{ fontWeight: '600', color: C.royalDark }}>#{order.id}</Txt></Txt>
            <Txt style={{ fontSize: 11, fontWeight: '600', color: C.emerald }}>{st.label(order.stage)}</Txt>
          </View>
          <Txt style={{ fontSize: 14, fontWeight: '600', marginTop: 4 }}>{order.designName}</Txt>
          {matchedDesign?.tags?.length ? <Txt style={{ fontSize: 12, color: ink(0.5) }}>{matchedDesign.tags.join(', ')}</Txt> : null}
          <Txt style={{ fontSize: 14, fontWeight: '600', marginTop: 4 }}>₹{order.amount.toLocaleString('en-IN')}</Txt>
          <Txt style={{ fontSize: 10, color: ink(0.4), marginTop: 8 }}>{t('orderTrackingExpectedDelivery')} {order.expectedDelivery || t('orderTrackingDefaultDelivery')}</Txt>
        </View>
      </Card>

      {order.stage !== 'Delivered' ? (
        <Button fullWidth style={{ marginTop: 16 }} onPress={() => advanceStage(order.id)}>{tr('orderTrackingTrackLive', 'Track Live')}</Button>
      ) : (
        <Button fullWidth style={{ marginTop: 16 }} onPress={() => navigate(`/delivery-confirmation/${order.id}`)}>{t('orderTrackingConfirmDelivery')}</Button>
      )}

      {/* NEW: rate & review once the outfit is delivered */}
      <ReviewBlock order={order} />

      {suggestions.length > 0 && (
        <View style={{ marginTop: 32 }}>
          <Txt style={{ fontSize: 14, fontWeight: '600', marginBottom: 12 }}>{tr('orderTrackingYouMayAlsoLike', 'You may also like')}</Txt>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
            {suggestions.map((d) => {
              const src = d.images ? resolveCatalogImage(d.images.full) : undefined;
              return (
                <Pressable key={d.id} onPress={() => navigate(`/designs/${d.id}`)} style={{ width: 112 }}>
                  <View>
                    {src ? <Image source={src} style={{ width: 112, height: 144, borderRadius: 12 }} resizeMode="cover" /> : <View style={{ width: 112, height: 144, borderRadius: 12, backgroundColor: roy(0.1) }} />}
                    <View style={{ position: 'absolute', top: 8, right: 8, width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.8)', alignItems: 'center', justifyContent: 'center' }}>
                      <Heart size={12} color={ink(0.6)} />
                    </View>
                  </View>
                  <Txt numberOfLines={1} style={{ fontSize: 11, color: ink(0.7), marginTop: 6 }}>{d.name}</Txt>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* After an order is placed: details + home. "Back to Designs" only makes sense before the order is confirmed. */}
      <Button fullWidth variant="outline" style={{ marginTop: 12 }} onPress={() => setShowDetails((v) => !v)}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Txt style={{ color: C.royal, fontSize: 14, fontWeight: '500' }}>{tr('orderTrackingViewDetails', 'View Order Details')}</Txt>
          {showDetails ? <ChevronUp size={15} color={C.royal} /> : <ChevronDown size={15} color={C.royal} />}
        </View>
      </Button>

      {showDetails && (
        <Card style={{ marginTop: 12, gap: 10 }}>
          {detailRows.map((r, i) => (
            <View key={`${r.label}-${i}`} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
              <Txt style={{ fontSize: 12, color: ink(0.5) }}>{r.label}</Txt>
              <Txt style={{ fontSize: 12, fontWeight: '600', color: C.royalDark, flexShrink: 1, textAlign: 'right' }}>{r.value}</Txt>
            </View>
          ))}
        </Card>
      )}

      <Button fullWidth variant="outline" style={{ marginTop: 12 }} onPress={() => navigate('/home', { reset: true })}>
        <Txt style={{ color: C.royal, fontSize: 14, fontWeight: '500' }}>{t('backToHome')}</Txt>
      </Button>
    </Page>
  );
}