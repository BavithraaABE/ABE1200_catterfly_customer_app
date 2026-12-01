// LOCATION: src/pages/LegalPolicy.tsx — customer-facing policy viewer route.
// Full legal wording must be supplied and approved by CATTERFLY; this page intentionally does not invent legal terms.
import React from 'react';
import { Pressable, View } from 'react-native';
import { FileText, ShieldCheck, Scale, Camera, ShoppingBag, Lock, HelpCircle } from 'lucide-react-native';
import { Page } from '../components/layout';
import { useNavigate, useParams } from '../nav/router';
import { C, gld, ink, roy } from '../theme';
import { Txt } from '../ui';

const CONTENT: Record<string, { title: string; icon: any; description: string }> = {
  'terms-of-use': { title: 'Terms of Use', icon: FileText, description: 'The terms that govern access to and use of CATTERFLY services, orders, appointments and customer accounts.' },
  'privacy-policy': { title: 'Privacy Policy', icon: ShieldCheck, description: 'How CATTERFLY collects, uses, stores, shares and protects customer personal information.' },
  'return-exchange-policy': { title: 'Return and Exchange Policy', icon: ShoppingBag, description: 'Customer-facing rules and steps for requesting a return or exchange.' },
  'cancellation-policy': { title: 'Cancellation Policy', icon: FileText, description: 'Customer-facing cancellation timelines, eligibility and applicable charges or refunds.' },
  'grievance-redressal': { title: 'Grievance Redressal', icon: Scale, description: 'How customers can raise a grievance and contact the designated grievance channel.' },
  'privacy-centre': { title: 'Privacy Centre', icon: Lock, description: 'Customer privacy choices, data requests, consent preferences and withdrawal options.' },
  faqs: { title: 'FAQs', icon: HelpCircle, description: 'Answers to common questions about CATTERFLY accounts, orders, payments, appointments and services.' },
  'customer-consent-photo-usage': { title: 'Customer Consent and Photo Usage Policy', icon: Camera, description: 'Explains service-related photo collection separately from optional promotional, marketing or social-media use.' },
};

export default function LegalPolicy() {
  const navigate = useNavigate();
  const { slug = '' } = useParams<{ slug: string }>();
  const policy = CONTENT[slug] ?? CONTENT['terms-of-use'];
  const Icon = policy.icon;
  return (
    <Page title={policy.title}>
      <View style={{ padding: 20, gap: 16 }}>
        <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: gld(0.14), alignItems: 'center', justifyContent: 'center' }}><Icon size={21} color={C.goldDark} /></View>
        <Txt display style={{ fontSize: 19, fontWeight: '600', color: C.royalDark }}>{policy.title}</Txt>
        <Txt style={{ fontSize: 13, lineHeight: 21, color: ink(0.65) }}>{policy.description}</Txt>
        <View style={{ padding: 16, borderRadius: 16, borderWidth: 1, borderColor: roy(0.12), backgroundColor: '#fff', gap: 8 }}>
          <Txt style={{ fontSize: 13, fontWeight: '600', color: C.royalDark }}>Policy document</Txt>
          <Txt style={{ fontSize: 12, lineHeight: 19, color: ink(0.58) }}>The approved CATTERFLY policy wording has not been provided in the project source. Add the final, legally reviewed document content here before publishing this page. This placeholder is not a substitute for the policy itself.</Txt>
        </View>
        {slug === 'customer-consent-photo-usage' && <View style={{ padding: 14, borderRadius: 14, backgroundColor: '#F8F4EC' }}><Txt style={{ fontSize: 12, lineHeight: 19, color: ink(0.65) }}>Service-related photo collection and optional promotional photo usage must be requested as separate choices. Refusing promotional use must not affect access to the service.</Txt></View>}
        <Pressable onPress={() => navigate(-1)} style={{ paddingVertical: 14, borderRadius: 14, backgroundColor: C.royal, alignItems: 'center' }}><Txt style={{ color: '#fff', fontSize: 13, fontWeight: '600' }}>Back to Settings</Txt></Pressable>
      </View>
    </Page>
  );
}
