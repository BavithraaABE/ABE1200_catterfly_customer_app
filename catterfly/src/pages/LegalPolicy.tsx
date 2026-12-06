// LOCATION: src/pages/LegalPolicy.tsx — customer-facing policy viewer route (/legal/:slug).
// Content lives in src/data/legalPolicies.ts. DRAFT wording: must be reviewed by an Indian lawyer before publication.
import React from 'react';
import { Pressable, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { Page } from '../components/layout';
import { useNavigate, useParams } from '../nav/router';
import { C, gld, ink, roy } from '../theme';
import { Txt } from '../ui';
import { LEGAL, getPolicy, getPolicyMeta, policyRoute, refRoute, POLICIES, POLICY_NO } from '../data/legalPolicies';

export default function LegalPolicy() {
  const navigate = useNavigate();
  const { slug = '' } = useParams<{ slug: string }>();
  const policy = getPolicy(slug) ?? POLICIES[0];
  const Icon = policy.icon;
  const meta = getPolicyMeta(policy.slug);
  const related = (policy.related ?? []).map(getPolicy).filter(Boolean) as typeof POLICIES;

  return (
    <Page title={policy.title}>
      <View style={{ padding: 20, gap: 16 }}>
        <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: gld(0.14), alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={21} color={C.goldDark} />
        </View>
        <View style={{ gap: 4 }}>
          <Txt style={{ fontSize: 10, fontWeight: '600', letterSpacing: 1.4, textTransform: 'uppercase', color: gld(0.85) }}>{policy.kind}</Txt>
          <Txt display style={{ fontSize: 19, fontWeight: '600', color: C.royalDark }}>{POLICY_NO[policy.slug] ? `${POLICY_NO[policy.slug]}. ` : ''}{policy.title}</Txt>
          <Txt style={{ fontSize: 11, color: ink(0.45) }}>Version {meta.version}</Txt>
          <Txt style={{ fontSize: 11, color: ink(0.45) }}>Effective date: {meta.effectiveDate}</Txt>
          <Txt style={{ fontSize: 11, color: ink(0.45) }}>Last updated: {meta.lastUpdated}</Txt>
        </View>

        {policy.intro ? <Txt style={{ fontSize: 13, lineHeight: 21, color: ink(0.65) }}>{policy.intro}</Txt> : null}

        {(policy.sections ?? []).map(section => (
          <View key={section.heading} style={{ padding: 16, borderRadius: 16, borderWidth: 1, borderColor: roy(0.12), backgroundColor: '#fff', gap: 8 }}>
            <Txt style={{ fontSize: 13, fontWeight: '600', color: C.royalDark }}>{section.heading}</Txt>
            {section.body.map((line, i) => {
              if (line.startsWith('@ref ')) {
                const [slugPart, ...textParts] = line.slice(5).split('|');
                return (
                  <Pressable key={i} onPress={() => navigate(refRoute(slugPart.trim()))} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Txt style={{ flex: 1, fontSize: 12, lineHeight: 19, fontWeight: '600', color: C.goldDark }}>{textParts.join('|')}</Txt>
                    <ChevronRight size={14} color={C.goldDark} />
                  </Pressable>
                );
              }
              if (line.startsWith('Q: ')) {
                return <Txt key={i} style={{ fontSize: 12.5, lineHeight: 19, fontWeight: '700', color: C.royal, marginTop: i === 0 ? 0 : 6 }}>{line.slice(3)}</Txt>;
              }
              return <Txt key={i} style={{ fontSize: 12, lineHeight: 19, color: ink(0.62) }}>{line}</Txt>;
            })}
          </View>
        ))}

        {policy.slug === 'customer-consent-photo-usage' && (
          <View style={{ padding: 14, borderRadius: 14, backgroundColor: '#F8F4EC' }}>
            <Txt style={{ fontSize: 12, lineHeight: 19, color: ink(0.65) }}>
              Service-related photo collection and optional promotional or AI use are separate choices. Refusing the optional uses never affects access to the service.
            </Txt>
          </View>
        )}

        {related.length > 0 && (
          <View style={{ gap: 8 }}>
            <Txt style={{ fontSize: 10, fontWeight: '600', letterSpacing: 1.4, textTransform: 'uppercase', color: gld(0.85) }}>Related policies</Txt>
            <View style={{ backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: gld(0.14), paddingHorizontal: 14 }}>
              {related.map((r, i) => (
                <Pressable
                  key={r.slug}
                  onPress={() => navigate(policyRoute(r))}
                  style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 13, borderBottomWidth: i === related.length - 1 ? 0 : 1, borderBottomColor: gld(0.12) }}
                >
                  <Txt style={{ flex: 1, fontSize: 12.5, fontWeight: '500', color: C.royalDark }}>{r.title}</Txt>
                  <ChevronRight size={15} color={ink(0.35)} />
                </Pressable>
              ))}
            </View>
          </View>
        )}

        <View style={{ padding: 14, borderRadius: 14, backgroundColor: '#F8F4EC', gap: 3 }}>
          <Txt style={{ fontSize: 11, fontWeight: '600', color: C.royalDark }}>{LEGAL.legalName}</Txt>
          <Txt style={{ fontSize: 11, lineHeight: 17, color: ink(0.6) }}>{LEGAL.address}</Txt>
          <Txt style={{ fontSize: 11, lineHeight: 17, color: ink(0.6) }}>Customer care: {LEGAL.supportEmail} · {LEGAL.supportPhone} ({LEGAL.customerCareHours})</Txt>
          <Txt style={{ fontSize: 11, lineHeight: 17, color: ink(0.6) }}>Grievance Officer: {LEGAL.grievanceOfficer} · {LEGAL.grievanceEmail}</Txt>
        </View>

        <Txt style={{ fontSize: 10, lineHeight: 16, color: ink(0.42) }}>
          Draft wording. Items in [square brackets] must be confirmed by CATTERFLY and the document reviewed by an Indian lawyer before publication.
        </Txt>

        <Pressable onPress={() => navigate(-1)} style={{ paddingVertical: 14, borderRadius: 14, backgroundColor: C.royal, alignItems: 'center' }}>
          <Txt style={{ color: '#fff', fontSize: 13, fontWeight: '600' }}>Back</Txt>
        </Pressable>
      </View>
    </Page>
  );
}