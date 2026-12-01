import React from 'react';
import { Pressable, View } from 'react-native';
import {
  Camera, ChevronRight, FileText, HelpCircle, Lock, Scale,
  ShieldCheck, ShoppingBag, XCircle,
} from 'lucide-react-native';
import { Page } from '../components/layout';
import { useNavigate } from '../nav/router';
import { C, gld, ink } from '../theme';
import { Txt } from '../ui';

const policies = [
  { title: 'Terms of Use', slug: 'terms-of-use', icon: FileText, description: 'Terms governing CATTERFLY accounts, orders and services.' },
  { title: 'Privacy Policy', slug: 'privacy-policy', icon: ShieldCheck, description: 'How customer personal information is handled.' },
  { title: 'Return and Exchange Policy', slug: 'return-exchange-policy', icon: ShoppingBag, description: 'Return and exchange eligibility and process.' },
  { title: 'Cancellation Policy', slug: 'cancellation-policy', icon: XCircle, description: 'Order and appointment cancellation information.' },
  { title: 'Grievance Redressal', slug: 'grievance-redressal', icon: Scale, description: 'How to raise a formal customer grievance.' },
  { title: 'Privacy Centre', slug: 'privacy-centre', icon: Lock, description: 'Privacy choices and consent preferences.' },
  { title: 'FAQs', slug: 'faqs', icon: HelpCircle, description: 'Answers to common customer questions.' },
  { title: 'Customer Consent and Photo Usage Policy', slug: 'customer-consent-photo-usage', icon: Camera, description: 'Service photo collection and optional promotional use.' },
];

export default function LegalPolicies() {
  const navigate = useNavigate();

  return (
    <Page title="Legal and Policies" contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 28 }}>
      <Txt style={{ color: ink(0.58), fontSize: 12, lineHeight: 19, marginBottom: 14 }}>
        Review CATTERFLY customer-facing terms, policies and privacy information.
      </Txt>
      <View style={{ backgroundColor: '#fff', borderRadius: 20, paddingHorizontal: 14, borderWidth: 1, borderColor: gld(0.14) }}>
        {policies.map((policy, index) => {
          const Icon = policy.icon;
          return (
            <Pressable
              key={policy.slug}
              onPress={() => navigate(`/legal/${policy.slug}`)}
              style={{
                flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 15,
                borderBottomWidth: index === policies.length - 1 ? 0 : 1,
                borderBottomColor: gld(0.12),
              }}
            >
              <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: gld(0.12), alignItems: 'center', justifyContent: 'center' }}>
                <Icon size={17} color={C.goldDark} />
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <Txt style={{ fontSize: 13, fontWeight: '600', color: C.royalDark }}>{policy.title}</Txt>
                <Txt style={{ fontSize: 11, lineHeight: 16, color: ink(0.52) }}>{policy.description}</Txt>
              </View>
              <ChevronRight size={16} color={ink(0.35)} />
            </Pressable>
          );
        })}
      </View>
      <Txt style={{ fontSize: 10, lineHeight: 16, color: ink(0.42), marginTop: 14 }}>
        Policy documents must contain CATTERFLY-approved wording before the app is published.
      </Txt>
    </Page>
  );
}
