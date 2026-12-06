// LOCATION: src/pages/Faqs.tsx   (NEW file)  — route /faqs
// Customer FAQs: short answers by category, each with a link to the CONTROLLING policy. Content: src/data/faqs.ts.
// Rule shown on the page: if an answer differs from the detailed policy, the policy controls (subject to law and statutory rights).
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { ChevronDown, ChevronRight, ChevronUp, Search } from 'lucide-react-native';
import { Page } from '../components/layout';
import { FAQ_CATEGORIES, type FaqItem } from '../data/faqs';
import { getPolicy, getPolicyMeta, policyRoute, refRoute } from '../data/legalPolicies';
import { useNavigate } from '../nav/router';
import { C, gld, ink, roy } from '../theme';
import { Field, Txt } from '../ui';

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: active ? C.royal : roy(0.15), backgroundColor: active ? C.royal : '#fff' }}
    >
      <Txt style={{ fontSize: 12, fontWeight: '600', color: active ? '#fff' : C.royalDark }}>{label}</Txt>
    </Pressable>
  );
}

function FaqRow({ item, open, onToggle }: { item: FaqItem; open: boolean; onToggle: () => void }) {
  const navigate = useNavigate();
  const Chevron = open ? ChevronUp : ChevronDown;
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: gld(0.14) }}>
      <Pressable onPress={onToggle} accessibilityRole="button" accessibilityState={{ expanded: open }} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 14 }}>
        <Txt style={{ flex: 1, fontSize: 13, fontWeight: '600', lineHeight: 19, color: C.royal }}>{item.q}</Txt>
        <Chevron size={16} color={ink(0.4)} />
      </Pressable>
      {open ? (
        <View style={{ paddingBottom: 14, gap: 10 }}>
          <Txt style={{ fontSize: 12.5, lineHeight: 20, color: ink(0.68) }}>{item.a}</Txt>
          {item.cta ? (
            <Pressable onPress={() => navigate(item.cta!.to)} accessibilityRole="button" style={{ alignSelf: 'flex-start', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: C.gold, backgroundColor: gld(0.1) }}>
              <Txt style={{ fontSize: 12, fontWeight: '600', color: C.goldDark }}>{item.cta.label}</Txt>
            </Pressable>
          ) : null}
          <View style={{ gap: 2 }}>
            <Txt style={{ fontSize: 10, fontWeight: '600', letterSpacing: 1.2, textTransform: 'uppercase', color: gld(0.9) }}>Controlling policy</Txt>
            {item.policies.map((slug) => {
              const p = getPolicy(slug);
              if (!p) return null;
              return (
                <Pressable key={slug} onPress={() => navigate(refRoute(slug))} accessibilityRole="link" accessibilityLabel={`Read ${p.title}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6 }}>
                  <Txt style={{ flex: 1, fontSize: 12, fontWeight: '600', color: C.goldDark }}>{p.title}</Txt>
                  <ChevronRight size={14} color={C.goldDark} />
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}
    </View>
  );
}

export default function Faqs() {
  const navigate = useNavigate();
  const [cat, setCat] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<Set<string>>(new Set());

  const q = query.trim().toLowerCase();
  const groups = useMemo(
    () =>
      FAQ_CATEGORIES.filter((c) => cat === 'all' || c.id === cat)
        .map((c) => ({ ...c, items: c.items.filter((i) => !q || i.q.toLowerCase().includes(q) || i.a.toLowerCase().includes(q) || c.title.toLowerCase().includes(q)) }))
        .filter((c) => c.items.length > 0),
    [cat, q],
  );
  const toggle = (id: string) =>
    setOpen((s) => {
      const n = new Set(s);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });

  return (
    <Page title="FAQs" contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 40, gap: 14 }}>
      <Txt style={{ fontSize: 12, lineHeight: 19, color: ink(0.55) }}>Quick answers only. Each one links to the policy that controls it.</Txt>

      <View>
        <View style={{ position: 'absolute', left: 14, top: 14, zIndex: 1 }} pointerEvents="none">
          <Search size={16} color={ink(0.4)} />
        </View>
        <Field value={query} onChangeText={setQuery} placeholder="Search questions" style={{ paddingLeft: 40 }} accessibilityLabel="Search FAQs" returnKeyType="search" />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 2 }}>
        <Chip label="All" active={cat === 'all'} onPress={() => setCat('all')} />
        {FAQ_CATEGORIES.map((c) => (
          <Chip key={c.id} label={c.title} active={cat === c.id} onPress={() => setCat(c.id)} />
        ))}
      </ScrollView>

      {groups.length === 0 ? (
        <View style={{ padding: 16, borderRadius: 16, borderWidth: 1, borderColor: roy(0.12), backgroundColor: '#fff', gap: 6 }}>
          <Txt style={{ fontSize: 13, fontWeight: '600' }}>No matching question</Txt>
          <Txt style={{ fontSize: 12, lineHeight: 19, color: ink(0.6) }}>Try different words, or ask us directly in Help & Support.</Txt>
        </View>
      ) : (
        groups.map((g) => (
          <View key={g.id} style={{ paddingHorizontal: 16, paddingTop: 14, borderRadius: 18, borderWidth: 1, borderColor: roy(0.12), backgroundColor: '#fff' }}>
            <Txt style={{ fontSize: 10, fontWeight: '600', letterSpacing: 1.5, textTransform: 'uppercase', color: gld(0.9), marginBottom: 2 }}>{g.title}</Txt>
            {g.items.map((item) => (
              <FaqRow key={item.id} item={item} open={open.has(item.id)} onToggle={() => toggle(item.id)} />
            ))}
          </View>
        ))
      )}

      <View style={{ padding: 14, borderRadius: 14, backgroundColor: '#F8F4EC', gap: 8 }}>
        <Txt style={{ fontSize: 11.5, lineHeight: 18, color: ink(0.62) }}>
          Version {getPolicyMeta('faqs').version} · Effective {getPolicyMeta('faqs').effectiveDate} · Last updated {getPolicyMeta('faqs').lastUpdated}. These FAQs are a summary and create no new terms. If an answer differs from a detailed policy, the policy applies, subject to applicable law and your statutory rights.
        </Txt>
        <Pressable onPress={() => navigate('/help-support')} accessibilityRole="link" style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Txt style={{ flex: 1, fontSize: 12.5, fontWeight: '600', color: C.goldDark }}>Still need help? Contact Help & Support</Txt>
          <ChevronRight size={14} color={C.goldDark} />
        </Pressable>
        <Pressable onPress={() => navigate(policyRoute(getPolicy('grievance-redressal')!))} accessibilityRole="link" style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Txt style={{ flex: 1, fontSize: 12.5, fontWeight: '600', color: C.goldDark }}>To raise a complaint, see Grievance Redressal</Txt>
          <ChevronRight size={14} color={C.goldDark} />
        </Pressable>
      </View>
    </Page>
  );
}