// LOCATION: src/components/PayNowBanner.tsx   (NEW file)
import React from 'react';
import { ChevronRight, Wallet } from 'lucide-react-native';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import { useOrders } from '../contexts/OrderContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useNavigate } from '../nav/router';
import { C, shadow } from '../theme';
import { Txt } from '../ui';

const TEXT = {
  en: { pay: 'Pay', one: 'Payment pending', many: 'orders waiting for payment', tap: 'Tap to pay in one step' },
  ta: { pay: 'செலுத்து', one: 'கட்டணம் நிலுவையில் உள்ளது', many: 'ஆர்டர்கள் கட்டணத்திற்காக காத்திருக்கின்றன', tap: 'ஒரே தொடுதலில் செலுத்தவும்' },
} as const;

/**
 * One-tap "Pay now" strip. Shows nothing when there is nothing to pay.
 *  - no props      -> shows on Home (newest pending order, or a count if several)
 *  - orderId prop  -> shows only if THAT order is unpaid (use on the tracking page)
 */
export function PayNowBanner({ orderId, style }: { orderId?: string; style?: StyleProp<ViewStyle> }) {
  const navigate = useNavigate();
  const { pendingPayments } = useOrders();
  const { language } = useLanguage();
  const s = TEXT[language] ?? TEXT.en;

  const list = orderId ? pendingPayments.filter((o) => o.id === orderId) : pendingPayments;
  if (list.length === 0) return null;

  const first = list[0];
  const goPay = () => (list.length === 1 ? navigate(`/pay/${first.id}`) : navigate('/orders'));

  return (
    <Pressable
      onPress={goPay}
      style={[
        { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 18, backgroundColor: C.royal, padding: 14, borderWidth: 1, borderColor: C.gold },
        shadow(6, C.royal, 0.3),
        style,
      ]}
    >
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center' }}>
        <Wallet size={18} color={C.royalDark} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt numberOfLines={1} style={{ color: '#fdf6ec', fontSize: 13, fontWeight: '600' }}>
          {list.length === 1 ? `${s.one} · ₹${first.amount.toLocaleString('en-IN')}` : `${list.length} ${s.many}`}
        </Txt>
        <Txt numberOfLines={1} style={{ color: 'rgba(253,246,236,0.7)', fontSize: 11, marginTop: 2 }}>
          {list.length === 1 ? first.designName : s.tap}
        </Txt>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2, borderRadius: 999, backgroundColor: C.goldLight, paddingLeft: 14, paddingRight: 8, paddingVertical: 8 }}>
        <Txt style={{ fontSize: 12, fontWeight: '700', color: C.royalDark }}>{s.pay}</Txt>
        <ChevronRight size={14} color={C.royalDark} />
      </View>
    </Pressable>
  );
}