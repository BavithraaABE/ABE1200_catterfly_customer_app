// LOCATION: src/pages/LegalPolicies.tsx   (REPLACE the existing file)  — route /legal-policies  (Profile → Legal and Policies)
// CHANGE: grouped and numbered as recommended — Master document · Detailed customer policies · Interactive feature (Privacy Centre, "Open controls").
//         Each policy row shows its own version. The grouping / numbering / versions live in src/data/legalPolicies.ts (POLICY_GROUPS, POLICY_NO, getPolicyMeta).
import React from 'react';
import { Pressable, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { Page } from '../components/layout';
import { useNavigate } from '../nav/router';
import { C, gld, ink } from '../theme';
import { Txt } from '../ui';
import { LEGAL, POLICY_GROUPS, POLICY_NO, getPolicy, getPolicyMeta, policyRoute, type PolicyDoc } from '../data/legalPolicies';

function Row({ policy, last }: { policy: PolicyDoc; last: boolean }) {
  const navigate = useNavigate();
  const Icon = policy.icon;
  const interactive = policy.kind === 'Interactive';
  const meta = getPolicyMeta(policy.slug);
  return (
    <Pressable
      onPress={() => navigate(policyRoute(policy))}
      accessibilityRole="button"
      accessibilityLabel={`${POLICY_NO[policy.slug]}. ${policy.title}`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 15, borderBottomWidth: last ? 0 : 1, borderBottomColor: gld(0.12) }}
    >
      <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: gld(0.12), alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={17} color={C.goldDark} />
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <Txt style={{ fontSize: 13, fontWeight: '600', color: C.royalDark }}>{POLICY_NO[policy.slug]}. {policy.title}</Txt>
        <Txt style={{ fontSize: 11, lineHeight: 16, color: ink(0.52) }}>{policy.description}</Txt>
        {!interactive ? <Txt style={{ fontSize: 10, color: ink(0.4) }}>Version {meta.version}</Txt> : null}
      </View>
      {interactive ? (
        <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: C.royal }}>
          <Txt style={{ fontSize: 10.5, fontWeight: '600', color: '#fff' }}>Open</Txt>
        </View>
      ) : (
        <ChevronRight size={16} color={ink(0.35)} />
      )}
    </Pressable>
  );
}

export default function LegalPolicies() {
  return (
    <Page title="Legal and Policies" contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 28 }}>
      <Txt style={{ color: ink(0.58), fontSize: 12, lineHeight: 19, marginBottom: 14 }}>
        Review CATTERFLY customer-facing terms, policies and privacy information.
      </Txt>

      {POLICY_GROUPS.map((group) => {
        const docs = group.slugs.map(getPolicy).filter(Boolean) as PolicyDoc[];
        return (
          <View key={group.title} style={{ marginBottom: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 8 }}>
              <Txt style={{ fontSize: 10, fontWeight: '600', letterSpacing: 1.5, textTransform: 'uppercase', color: gld(0.9) }}>{group.title}</Txt>
              {group.caption ? <Txt style={{ fontSize: 10.5, color: ink(0.45) }}>{group.caption}</Txt> : null}
            </View>
            <View style={{ backgroundColor: '#fff', borderRadius: 20, paddingHorizontal: 14, borderWidth: 1, borderColor: gld(0.14) }}>
              {docs.map((policy, i) => (
                <Row key={policy.slug} policy={policy} last={i === docs.length - 1} />
              ))}
            </View>
          </View>
        );
      })}

      <View style={{ padding: 14, borderRadius: 14, backgroundColor: '#F8F4EC', gap: 3 }}>
        <Txt style={{ fontSize: 11, fontWeight: '600', color: C.royalDark }}>{LEGAL.legalName}</Txt>
        <Txt style={{ fontSize: 11, lineHeight: 17, color: ink(0.6) }}>{LEGAL.address}</Txt>
        <Txt style={{ fontSize: 11, lineHeight: 17, color: ink(0.6) }}>Customer care: {LEGAL.supportEmail} · {LEGAL.supportPhone} ({LEGAL.customerCareHours})</Txt>
        <Txt style={{ fontSize: 11, lineHeight: 17, color: ink(0.6) }}>Grievance Officer: {LEGAL.grievanceOfficer} · {LEGAL.grievanceEmail}</Txt>
      </View>
      <Txt style={{ fontSize: 10, lineHeight: 16, color: ink(0.42), marginTop: 14 }}>
        Draft wording — to be reviewed by CATTERFLY and an Indian lawyer before publication.
      </Txt>
    </Page>
  );
}