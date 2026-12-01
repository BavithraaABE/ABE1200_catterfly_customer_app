// LOCATION: src/pages/PaymentSuccess.tsx   (REPLACE the existing file)
// CHANGE (Order confirmation): the confirmation screen now shows the unique Order ID, the verified payment reference and everything linked to that
//         Order ID (materials, measurement profile, design selections, delivery address) plus the full Price Summary — all read from the FROZEN
//         order record, so it never changes if the customer edits their profile or preferences later.
// NEEDS: src/components/PriceSummaryCard.tsx (new), Order.confirmation in src/types/index.ts.
import React, { type ReactNode } from 'react';
import { CheckCircle2 } from 'lucide-react-native';
import { View } from 'react-native';
import { Page } from '../components/layout';
import { PriceSummaryBody } from '../components/PriceSummaryCard';
import { useOrders } from '../contexts/OrderContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useNavigate, useParams } from '../nav/router';
import { rupee, useLocalize, useSummaryText } from '../lib/orderSummary';
import { C, ink, roy } from '../theme';
import { Button, Card, Txt } from '../ui';

const T = {
  en: {
    placedOn: 'Placed on', reference: 'Payment reference', linked: 'Linked to this order', materials: 'Material ID', materialsMany: 'Material IDs', none: 'Fabric included in design',
    measurement: 'Measurements', profile: 'Profile', confirmedOn: 'Confirmed on', designs: 'Design selections', references: 'Uploaded references', review: 'CATTERFLY will review your uploads',
    address: 'Delivery address', notApplicable: 'Not applicable (material only)', fixedCopy: 'Saved as a fixed copy — later profile changes will not affect this order',
    price: 'Price summary', sent: 'A confirmation has been sent to your notifications. Our team can see your complete order details.', customerId: 'Customer ID', cartId: 'Cart ID',
  },
  ta: {
    placedOn: 'ஆர்டர் செய்த தேதி', reference: 'கட்டண குறிப்பு எண்', linked: 'இந்த ஆர்டருடன் இணைக்கப்பட்டவை', materials: 'துணி ஐடி', materialsMany: 'துணி ஐடிகள்', none: 'துணி டிசைன் விலையில் சேர்க்கப்பட்டுள்ளது',
    measurement: 'அளவீடுகள்', profile: 'புரொஃபைல்', confirmedOn: 'உறுதி செய்த தேதி', designs: 'டிசைன் தேர்வுகள்', references: 'பதிவேற்றிய படங்கள்', review: 'உங்கள் பதிவேற்றங்களை CATTERFLY சரிபார்க்கும்',
    address: 'டெலிவரி முகவரி', notApplicable: 'பொருந்தாது (துணி மட்டும்)', fixedCopy: 'நிலையான நகலாக சேமிக்கப்பட்டது — பின்னர் புரொஃபைலை மாற்றினாலும் இந்த ஆர்டர் மாறாது',
    price: 'விலை சுருக்கம்', sent: 'உறுதிப்படுத்தல் உங்கள் அறிவிப்புகளுக்கு அனுப்பப்பட்டுள்ளது. எங்கள் குழு உங்கள் முழு ஆர்டர் விவரங்களையும் பார்க்க முடியும்.', customerId: 'வாடிக்கையாளர் ஐடி', cartId: 'கார்ட் ஐடி',
  },
} as const;

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
      <Txt style={{ fontSize: 13, color: ink(0.55) }}>{label}</Txt>
      <Txt mono={mono} style={{ fontSize: 13, fontWeight: '600', flex: 1, textAlign: 'right' }}>{value}</Txt>
    </View>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ paddingTop: 12, marginTop: 12, borderTopWidth: 1, borderTopColor: roy(0.08), gap: 6 }}>
      <Txt style={{ fontSize: 11, fontWeight: '700', color: C.goldDark, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 2 }}>{title}</Txt>
      {children}
    </View>
  );
}

export default function PaymentSuccess() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { orders } = useOrders();
  const { language } = useLanguage();
  const x = useSummaryText();
  const loc = useLocalize();
  const L = T[language === 'ta' ? 'ta' : 'en'];
  const order = orders.find((o) => o.id === id);
  const conf = order?.confirmation;
  const sum = order?.checkoutSummary;
  const snap = order?.measurementSnapshot;
  const materialOnly = !!order?.materialOnly;

  return (
    <Page
      title=""
      onBack={() => navigate('/home', { reset: true })}
      contentStyle={{ paddingHorizontal: 20, paddingTop: 24, paddingBottom: 8, alignItems: 'center' }}
      bottom={
        <View style={{ gap: 10 }}>
          <Button fullWidth onPress={() => navigate(order ? `/order-tracking/${order.id}` : '/orders', { replace: true })}>{x('trackOrder')}</Button>
          <Button fullWidth variant="outline" onPress={() => navigate('/home', { reset: true })}>{x('backHome')}</Button>
        </View>
      }
    >
      <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: 'rgba(5,150,105,0.12)', alignItems: 'center', justifyContent: 'center' }}>
        <CheckCircle2 size={56} color={C.emerald} strokeWidth={1.8} />
      </View>
      <Txt display style={{ fontSize: 24, fontWeight: '700', marginTop: 18, textAlign: 'center' }}>{x('okTitle')}</Txt>
      <Txt style={{ fontSize: 16, fontWeight: '600', color: C.emerald, marginTop: 6 }}>{x('okSub')}</Txt>

      {order && (
        <View style={{ alignSelf: 'stretch', alignItems: 'center', marginTop: 14, paddingVertical: 12, borderRadius: 14, backgroundColor: roy(0.05) }}>
          <Txt style={{ fontSize: 11, color: ink(0.5), letterSpacing: 0.8, textTransform: 'uppercase' }}>{x('orderId')}</Txt>
          <Txt mono style={{ fontSize: 24, fontWeight: '700', color: C.royal, marginTop: 2 }}>{`#${order.id}`}</Txt>
        </View>
      )}

      <Txt style={{ fontSize: 13, color: ink(0.55), textAlign: 'center', marginTop: 12, lineHeight: 20, paddingHorizontal: 12 }}>{x('okNote')}</Txt>

      {order && (
        <Card style={{ alignSelf: 'stretch', marginTop: 20 }}>
          <View style={{ gap: 8 }}>
            <Row label={x('design')} value={order.designName} />
            <Row label={L.placedOn} value={order.placedOn} />
            <Row label={x('amountPaid')} value={rupee(sum?.finalPayable ?? order.amount)} />
            {order.paymentMethod ? <Row label={x('paidVia')} value={loc(order.paymentMethod)} /> : null}
            {conf?.paymentReference ? <Row label={L.reference} value={conf.paymentReference} mono /> : null}
          </View>

          {conf && sum && (
            <Block title={L.linked}>
              <Row label={L.customerId} value={conf.links.customerId || '—'} mono />
              <Row label={L.cartId} value={conf.links.cartId || '—'} mono />
              <Row label={conf.links.materialIds.length > 1 ? L.materialsMany : L.materials} value={conf.links.materialIds.length ? conf.links.materialIds.join(', ') : L.none} mono={!!conf.links.materialIds.length} />
              <Row label={L.designs} value={conf.links.designIds.join(', ') || '—'} mono />
              {conf.links.referenceIds.length > 0 ? <Row label={L.references} value={`${conf.links.referenceIds.length}`} /> : null}
              {sum.design.reviewStatus === 'pending_review' ? <Txt style={{ fontSize: 12, fontWeight: '600', color: C.goldDark }}>{L.review}</Txt> : null}
            </Block>
          )}

          <Block title={L.measurement}>
            {materialOnly || !snap ? (
              <Txt style={{ fontSize: 13, color: ink(0.45) }}>{L.notApplicable}</Txt>
            ) : (
              <>
                <Row label={L.profile} value={`${snap.profileName} · v${snap.version ?? 1}`} />
                <Row label={L.confirmedOn} value={new Date(snap.confirmedAt).toLocaleString('en-IN')} />
                <Txt style={{ fontSize: 11.5, color: C.emerald, fontWeight: '600' }}>{L.fixedCopy}</Txt>
              </>
            )}
          </Block>

          {order.deliveryAddress ? (
            <Block title={L.address}>
              <Txt style={{ fontSize: 13, color: ink(0.85), lineHeight: 19 }}>{`${order.deliveryAddress.label} · ${order.deliveryAddress.line}`}</Txt>
            </Block>
          ) : null}

          {sum ? (
            <Block title={L.price}>
              <PriceSummaryBody summary={sum} />
            </Block>
          ) : null}

          <View style={{ height: 1, backgroundColor: roy(0.08), marginTop: 14 }} />
          <Txt style={{ fontSize: 11.5, color: ink(0.5), textAlign: 'center', marginTop: 10, lineHeight: 17 }}>{L.sent}</Txt>
          <Txt onPress={() => navigate('/orders', { replace: true })} style={{ fontSize: 12, fontWeight: '700', color: C.royal, textAlign: 'center', marginTop: 10 }}>{x('viewOrders')}</Txt>
        </Card>
      )}
    </Page>
  );
}