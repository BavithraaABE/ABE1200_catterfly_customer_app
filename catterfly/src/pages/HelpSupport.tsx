// LOCATION: src/pages/HelpSupport.tsx
// UPDATED: Keeps the original call, email and studio contact section, and adds Help Centre topics,
// category FAQs, query submission/recent-query status, and the official CATTERFLY WhatsApp contact.
import React, { useState } from 'react';
import { Linking, Pressable, TextInput, View, Alert } from 'react-native';
import {
  ChevronDown, ChevronRight, Mail, Phone, Store, UserRound, RefreshCw, Coins,
  Gift, CreditCard, CircleHelp, MessageCircle, Send, Clock3,
} from 'lucide-react-native';
import { Page } from '../components/layout';
import { useLanguage } from '../contexts/LanguageContext';
import { CONTACT, callUs, emailUs } from '../data/contact';
import { C, gld, ink, roy, shadow } from '../theme';
import { Card, Txt } from '../ui';

const TEXT = {
  en: { title: 'Help & Support', heading: 'We are here to help', sub: 'Questions about your order, payment or appointment? Reach us any time.', call: 'Call us', mail: 'Email us', visit: 'Visit our studio' },
  ta: { title: 'உதவி & ஆதரவு', heading: 'உங்களுக்கு உதவ நாங்கள் இருக்கிறோம்', sub: 'ஆர்டர், கட்டணம் அல்லது அப்பாயின்ட்மென்ட் பற்றிய கேள்விகளா? எப்போது வேண்டுமானாலும் தொடர்பு கொள்ளுங்கள்.', call: 'அழைக்க', mail: 'மின்னஞ்சல் அனுப்ப', visit: 'எங்கள் ஸ்டூடியோவிற்கு வாருங்கள்' },
} as const;

type FAQ = { q: string; a: string };
type HelpCategory = { title: string; icon: typeof UserRound; faqs: FAQ[] };

const CATEGORIES: HelpCategory[] = [
  { title: 'Account', icon: UserRound, faqs: [
    { q: 'How can I update my account details?', a: 'Open Profile → My Account to review and update the personal details available in your account.' },
    { q: 'How can I change my password?', a: 'Open Profile → Settings and choose the password or authentication option available for your sign-in method.' },
  ] },
  { title: 'Returns and Exchanges', icon: RefreshCw, faqs: [
    { q: 'How do I request a return or exchange?', a: 'Open My Orders, select the relevant order and contact support with the order number and reason. Eligibility depends on the order and applicable return policy.' },
    { q: 'Can customised garments be returned?', a: 'Custom-made garment requests are reviewed according to the applicable alteration and order policy. Please contact support with your order details.' },
  ] },
  { title: 'CATTERFLY Credits', icon: Coins, faqs: [
    { q: 'Where can I view my credits?', a: 'Open Profile → Payment Methods / Payments and view the credits section, if credits are available on your account.' },
    { q: 'How are credits applied?', a: 'Available credits can be applied at checkout where the payment flow supports them. Any restrictions will be shown with the credit.' },
  ] },
  { title: 'Offers and Rewards', icon: Gift, faqs: [
    { q: 'Where can I find my coupons and reward points?', a: 'Open Profile → Offers & Rewards to view available offers, coupon details and reward information.' },
    { q: 'Why is my coupon not applying?', a: 'Check the coupon validity, minimum order value, eligible products and other terms before applying it at checkout.' },
  ] },
  { title: 'Payments', icon: CreditCard, faqs: [
    { q: 'Which payment methods are supported?', a: 'Available payment methods are displayed during checkout and in Profile → Payment Methods.' },
    { q: 'What should I do if payment is deducted but the order is not confirmed?', a: 'Keep the payment reference or transaction ID and contact support. Do not make another payment until the transaction is checked.' },
  ] },
  { title: 'FAQs', icon: CircleHelp, faqs: [
    { q: 'How can I track my order?', a: 'Open Profile → My Orders and select an order to view its current tracking information.' },
    { q: 'How do I book a measurement appointment?', a: 'Choose the measurement booking option during your design/order journey and select an available slot.' },
  ] },
];

type SupportQuery = { id: string; subject: string; message: string; createdAt: string; status: 'Submitted' | 'In review' | 'Resolved' };

function ContactRow({ icon: Icon, label, value, onPress }: { icon: typeof Phone; label: string; value: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12 }}>
      <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: gld(0.15), alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={19} color={C.goldDark} strokeWidth={1.7} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt style={{ fontSize: 11, color: ink(0.5) }}>{label}</Txt>
        <Txt numberOfLines={1} style={{ fontSize: 15, fontWeight: '600', color: C.royal, marginTop: 2 }}>{value}</Txt>
      </View>
      <ChevronRight size={16} color={roy(0.3)} />
    </Pressable>
  );
}

export default function HelpSupport() {
  const { language, t } = useLanguage();
  const s = TEXT[language] ?? TEXT.en;
  const [expanded, setExpanded] = useState<string | null>('Account');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [queries, setQueries] = useState<SupportQuery[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const waNumber = CONTACT.phoneDial.replace(/\D/g, '');
  const whatsappUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent('Hello CATTERFLY Support, I need help with my account/order.')}`;

  const submitQuery = () => {
    if (!subject.trim() || !message.trim()) {
      Alert.alert('Missing details', 'Please enter a subject and describe your query.');
      return;
    }
    setSubmitting(true);
    const item: SupportQuery = {
      id: `CFQ-${Date.now().toString().slice(-7)}`,
      subject: subject.trim(), message: message.trim(),
      createdAt: new Date().toLocaleString(), status: 'Submitted',
    };
    setQueries((current) => [item, ...current]);
    setSubject('');
    setMessage('');
    setSubmitting(false);
    Alert.alert('Query submitted', `Your query reference is ${item.id}. Connect this form to the CATTERFLY support backend to deliver it to the support team and sync its status.`);
  };

  return (
    <Page title={s.title} contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32 }}>
      {/* Original Help & Support content retained */}
      <Txt display style={{ fontSize: 19, fontWeight: '600' }}>{s.heading}</Txt>
      <Txt style={{ fontSize: 13, color: ink(0.55), marginTop: 6, lineHeight: 19 }}>{s.sub}</Txt>
      <Card style={{ marginTop: 22, paddingVertical: 6 }}>
        <ContactRow icon={Phone} label={s.call} value={CONTACT.phoneDisplay} onPress={callUs} />
        <View style={{ height: 1, backgroundColor: roy(0.08) }} />
        <ContactRow icon={Mail} label={s.mail} value={CONTACT.email} onPress={emailUs} />
      </Card>
      <View style={[{ flexDirection: 'row', gap: 12, marginTop: 18, borderRadius: 16, borderWidth: 1, borderColor: gld(0.3), backgroundColor: '#fff', padding: 16 }, shadow(2, C.royal, 0.05)]}>
        <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: roy(0.08), alignItems: 'center', justifyContent: 'center' }}>
          <Store size={16} color={C.royal} strokeWidth={1.6} />
        </View>
        <View style={{ flex: 1 }}>
          <Txt style={{ fontSize: 11, color: ink(0.5) }}>{s.visit}</Txt>
          <Txt style={{ fontSize: 13, fontWeight: '700', color: C.royal, marginTop: 2 }}>{t('drawerStudioName')}</Txt>
          <Txt style={{ fontSize: 12, color: roy(0.7), marginTop: 2, lineHeight: 17 }}>
            {t('drawerStudioAddressLine1')}{'\n'}{t('drawerStudioAddressLine2')}
          </Txt>
        </View>
      </View>

      {/* New central Help Centre */}
      <View style={{ marginTop: 28, marginBottom: 12 }}>
        <Txt display style={{ fontSize: 20, fontWeight: '600', color: C.royal }}>Help Centre</Txt>
        <Txt style={{ fontSize: 12, color: ink(0.55), marginTop: 4 }}>Browse help topics and find answers to common questions.</Txt>
      </View>
      {CATEGORIES.map(({ title, icon: Icon, faqs }) => {
        const isOpen = expanded === title;
        return (
          <View key={title} style={{ marginBottom: 9, borderRadius: 16, borderWidth: 1, borderColor: gld(isOpen ? 0.42 : 0.2), backgroundColor: '#fff', overflow: 'hidden' }}>
            <Pressable onPress={() => setExpanded(isOpen ? null : title)} style={{ flexDirection: 'row', alignItems: 'center', gap: 11, padding: 15 }}>
              <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: gld(0.14), alignItems: 'center', justifyContent: 'center' }}><Icon size={17} color={C.goldDark} /></View>
              <Txt style={{ flex: 1, color: C.royal, fontSize: 14, fontWeight: '700' }}>{title}</Txt>
              {isOpen ? <ChevronDown size={17} color={C.royal} /> : <ChevronRight size={17} color={C.royal} />}
            </Pressable>
            {isOpen && <View style={{ paddingHorizontal: 15, paddingBottom: 10 }}>
              {faqs.map((faq) => <View key={faq.q} style={{ paddingVertical: 11, borderTopWidth: 1, borderTopColor: roy(0.08) }}>
                <Txt style={{ color: C.royal, fontSize: 13, fontWeight: '700' }}>{faq.q}</Txt>
                <Txt style={{ color: ink(0.65), fontSize: 12, lineHeight: 18, marginTop: 5 }}>{faq.a}</Txt>
              </View>)}
            </View>}
          </View>
        );
      })}

      <View style={{ marginTop: 20, marginBottom: 10 }}>
        <Txt display style={{ fontSize: 19, fontWeight: '600', color: C.royal }}>Submit a query</Txt>
        <Txt style={{ fontSize: 12, color: ink(0.55), marginTop: 4 }}>Tell us what you need help with. Include your order ID if relevant.</Txt>
      </View>
      <Card style={{ padding: 16, gap: 11 }}>
        <Txt style={{ fontSize: 11, fontWeight: '700', color: C.royal }}>SUBJECT</Txt>
        <TextInput value={subject} onChangeText={setSubject} placeholder="e.g. Question about my order" placeholderTextColor={ink(0.35)} style={{ borderWidth: 1, borderColor: gld(0.3), borderRadius: 11, paddingHorizontal: 12, paddingVertical: 11, color: C.royal, fontSize: 13 }} />
        <Txt style={{ fontSize: 11, fontWeight: '700', color: C.royal }}>YOUR QUERY</Txt>
        <TextInput value={message} onChangeText={setMessage} placeholder="Describe your question or issue..." placeholderTextColor={ink(0.35)} multiline textAlignVertical="top" style={{ minHeight: 105, borderWidth: 1, borderColor: gld(0.3), borderRadius: 11, paddingHorizontal: 12, paddingVertical: 11, color: C.royal, fontSize: 13 }} />
        <Pressable disabled={submitting} onPress={submitQuery} style={{ backgroundColor: C.royal, borderRadius: 12, paddingVertical: 13, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 }}>
          <Send size={15} color="#fff" /><Txt style={{ color: '#fff', fontSize: 13, fontWeight: '700' }}>{submitting ? 'Submitting...' : 'Submit query'}</Txt>
        </Pressable>
      </Card>

      <View style={{ marginTop: 22, marginBottom: 10 }}>
        <Txt display style={{ fontSize: 19, fontWeight: '600', color: C.royal }}>Recent Queries</Txt>
        <Txt style={{ fontSize: 12, color: ink(0.55), marginTop: 4 }}>View the status of queries submitted in this session.</Txt>
      </View>
      {queries.length === 0 ? (
        <View style={{ borderRadius: 14, borderWidth: 1, borderColor: gld(0.2), padding: 16, backgroundColor: '#fff', alignItems: 'center' }}>
          <Clock3 size={20} color={C.goldDark} />
          <Txt style={{ color: ink(0.6), fontSize: 12, marginTop: 8 }}>No recent queries yet.</Txt>
        </View>
      ) : queries.map((query) => (
        <View key={query.id} style={{ borderRadius: 14, borderWidth: 1, borderColor: gld(0.2), padding: 14, backgroundColor: '#fff', marginBottom: 9 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Txt style={{ flex: 1, color: C.royal, fontSize: 13, fontWeight: '700' }}>{query.subject}</Txt>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: gld(0.13), borderRadius: 20, paddingHorizontal: 9, paddingVertical: 5 }}><Clock3 size={11} color={C.goldDark} /><Txt style={{ color: C.goldDark, fontSize: 10, fontWeight: '700' }}>{query.status}</Txt></View>
          </View>
          <Txt style={{ color: ink(0.55), fontSize: 10, marginTop: 5 }}>{query.id} · {query.createdAt}</Txt>
          <Txt style={{ color: ink(0.7), fontSize: 12, lineHeight: 17, marginTop: 8 }}>{query.message}</Txt>
        </View>
      ))}

      <Pressable onPress={() => Linking.openURL(whatsappUrl).catch(() => Alert.alert('Unable to open WhatsApp', 'Please try again or use the call/email options above.'))} style={{ marginTop: 18, borderRadius: 16, backgroundColor: '#176B45', padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' }}><MessageCircle size={20} color="#fff" /></View>
        <View style={{ flex: 1 }}>
          <Txt style={{ color: '#fff', fontSize: 14, fontWeight: '700' }}>WhatsApp Support</Txt>
          <Txt style={{ color: 'rgba(255,255,255,0.82)', fontSize: 11, marginTop: 3 }}>Chat with CATTERFLY customer support</Txt>
        </View>
        <ChevronRight size={18} color="#fff" />
      </Pressable>
    </Page>
  );
}
