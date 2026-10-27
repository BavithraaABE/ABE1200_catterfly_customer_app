// LOCATION: src/pages/Orders.tsx   (REPLACE the existing file)
import React from 'react';
import { ChevronRight, PackageSearch, Sparkles } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { AppShell } from '../components/layout';
import { useOrders } from '../contexts/OrderContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useNavigate } from '../nav/router';
import { useStageText } from '../lib/orderStages';
import { C, gld, ink, roy, shadow } from '../theme';
import { Badge, Hairline, Txt } from '../ui';

export default function Orders() {
  const navigate = useNavigate();
  const { orders } = useOrders();
  const { t, language } = useLanguage();
  const stageText = useStageText();
  const payLabel = language === 'ta' ? 'செலுத்து' : 'Pay now';
  const pendingLabel = language === 'ta' ? 'கட்டணம் நிலுவை' : 'Payment pending';

  // Unpaid orders first, so the customer never has to hunt for what to pay.
  const sorted = [...orders].sort((a, b) => Number(b.paymentStatus === 'pending') - Number(a.paymentStatus === 'pending'));

  return (
    <AppShell header={null} contentStyle={{ paddingHorizontal: 20, paddingTop: 60, paddingBottom: 24 }}>
      <Txt style={{ fontSize: 10, letterSpacing: 3, textTransform: 'uppercase', color: C.gold, fontWeight: '600', marginBottom: 6 }}>{t('ordersEyebrow' as any)}</Txt>
      <Txt display style={{ fontSize: 24, fontWeight: '600' }}>{t('myOrders')}</Txt>
      <Hairline colors={[gld(0.6), gld(0.2), 'transparent']} style={{ marginTop: 12 }} />

      {orders.length === 0 ? (
        <View style={{ alignItems: 'center', paddingVertical: 96 }}>
          <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: gld(0.1), borderWidth: 1, borderColor: gld(0.2), alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
            <PackageSearch size={24} color={ink(0.3)} strokeWidth={1.5} />
            <Sparkles size={12} color={gld(0.6)} style={{ position: 'absolute', top: -4, right: -4 }} />
          </View>
          <Txt display style={{ fontSize: 16, color: ink(0.7), marginBottom: 4 }}>{t('ordersEmptyTitle' as any)}</Txt>
          <Txt style={{ fontSize: 14, color: ink(0.4), textAlign: 'center', maxWidth: 220, lineHeight: 20 }}>{t('ordersEmpty')}</Txt>
        </View>
      ) : (
        <View style={{ marginTop: 28, gap: 14 }}>
          {sorted.map((o) => {
            const unpaid = o.paymentStatus === 'pending';
            return (
              <Pressable key={o.id} onPress={() => navigate(unpaid ? `/pay/${o.id}` : `/order-tracking/${o.id}`)}>
                <View style={[{ borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: unpaid ? C.gold : roy(0.05), paddingVertical: 16, paddingHorizontal: 16, overflow: 'hidden' }, shadow(2, '#000', 0.06)]}>
                  <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, backgroundColor: C.gold }} />
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                    <View style={{ flex: 1, minWidth: 0, paddingLeft: 4 }}>
                      <Txt display numberOfLines={1} style={{ fontSize: 15, fontWeight: '600' }}>{o.designName}</Txt>
                      <Txt style={{ fontSize: 11, color: ink(0.4), marginTop: 4 }}>
                        <Txt style={{ fontSize: 11, color: gld(0.8), fontWeight: '600' }}>#{o.id}</Txt> · {t('ordersPlacedOn')} {o.placedOn}
                      </Txt>
                      <View style={{ marginTop: 10, flexDirection: 'row', gap: 6 }}>
                        <Badge tone="gold">{stageText.label(o.stage)}</Badge>
                        {unpaid && <Badge tone="blush">{pendingLabel}</Badge>}
                      </View>
                    </View>
                    <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: roy(0.03), alignItems: 'center', justifyContent: 'center' }}>
                      <ChevronRight size={14} color={ink(0.3)} />
                    </View>
                  </View>
                  {unpaid && (
                    <Pressable
                      onPress={() => navigate(`/pay/${o.id}`)}
                      style={{ marginTop: 14, marginLeft: 4, borderRadius: 999, backgroundColor: C.royal, paddingVertical: 11, alignItems: 'center' }}
                    >
                      <Txt style={{ color: C.goldLight, fontSize: 13, fontWeight: '600' }}>{payLabel} · ₹{o.amount.toLocaleString('en-IN')}</Txt>
                    </Pressable>
                  )}
                </View>
              </Pressable>
            );
          })}
        </View>
      )}
    </AppShell>
  );
}