// LOCATION: src/pages/RewardsCampaignAdmin.tsx
// Admin-side offer/coupon/reward-campaign manager. Demo persistence is local AsyncStorage;
// connect the save handlers to the authenticated Admin API before production use.
import React, { useEffect, useState } from 'react';
import { Alert, Pressable, Switch, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Plus, Pencil, Trash2, Tag, Sparkles } from 'lucide-react-native';
import { Page } from '../components/layout';
import { C, ink } from '../theme';
import { Badge, Button, Card, Txt } from '../ui';

type Campaign = { id: string; title: string; code: string; description: string; type: 'Offer' | 'Coupon' | 'Reward campaign'; active: boolean; validUntil: string; terms: string };
const KEY = 'catterfly:admin:reward-campaigns:v1';
const seed: Campaign[] = [
  { id: 'welcome-10', title: 'Welcome offer', code: 'CAT10', description: '10% off first eligible order', type: 'Coupon', active: true, validUntil: '2027-12-31', terms: 'First order only. Minimum order ₹1,499.' },
  { id: 'referral-bonus', title: 'Refer & Earn', code: 'REFER200', description: 'Referral reward campaign', type: 'Reward campaign', active: true, validUntil: '2027-06-30', terms: 'Credited after referred customer completes a qualifying order.' },
];

const empty = (): Campaign => ({ id: '', title: '', code: '', description: '', type: 'Coupon', active: true, validUntil: '', terms: '' });

export default function RewardsCampaignAdmin() {
  const [items, setItems] = useState<Campaign[]>(seed);
  const [draft, setDraft] = useState<Campaign | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((raw) => { if (raw) setItems(JSON.parse(raw)); }).catch(() => {}).finally(() => setLoaded(true));
  }, []);
  useEffect(() => { if (loaded) AsyncStorage.setItem(KEY, JSON.stringify(items)).catch(() => {}); }, [items, loaded]);

  const update = (key: keyof Campaign, value: string | boolean) => setDraft((d) => d ? { ...d, [key]: value } : d);
  const save = () => {
    if (!draft || !draft.title.trim() || !draft.code.trim()) { Alert.alert('Required fields', 'Enter an offer title and coupon code.'); return; }
    const record = { ...draft, id: draft.id || `campaign-${Date.now()}`, code: draft.code.trim().toUpperCase() };
    setItems((prev) => draft.id ? prev.map((x) => x.id === draft.id ? record : x) : [record, ...prev]);
    setDraft(null);
  };
  const remove = (id: string) => Alert.alert('Delete campaign?', 'This removes the campaign from this local admin list.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => setItems((p) => p.filter((x) => x.id !== id)) }]);

  const Input = ({ label, value, onChangeText, placeholder, multiline = false }: { label: string; value: string; onChangeText: (v: string) => void; placeholder?: string; multiline?: boolean }) => (
    <View style={{ gap: 5, marginBottom: 12 }}>
      <Txt style={{ fontSize: 11, fontWeight: '600', color: ink(0.65) }}>{label}</Txt>
      <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} multiline={multiline} style={{ minHeight: multiline ? 76 : 44, borderWidth: 1, borderColor: 'rgba(169,124,63,0.3)', borderRadius: 11, paddingHorizontal: 12, paddingVertical: 10, color: C.royalDark, backgroundColor: '#fff', textAlignVertical: multiline ? 'top' : 'center', fontSize: 13 }} />
    </View>
  );

  return (
    <Page title="Rewards & Offers Admin" contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 36 }}>
      <Card style={{ marginBottom: 16, gap: 7 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Sparkles size={18} color={C.goldDark} />
          <Txt style={{ fontWeight: '700' }}>Campaign management</Txt>
        </View>
        <Txt style={{ color: ink(0.58), fontSize: 12, lineHeight: 18 }}>Create and maintain offers, coupon codes and reward campaigns. Changes in this starter screen are saved on this device; production activation must be connected to your secured Admin backend.</Txt>
        <Button fullWidth onPress={() => setDraft(empty())}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}><Plus size={16} color={C.royalDark}/><Txt style={{ fontWeight: '700' }}>Create new campaign</Txt></View></Button>
      </Card>

      {draft && (
        <Card style={{ marginBottom: 18 }}>
          <Txt display style={{ fontSize: 19, fontWeight: '600', marginBottom: 12 }}>{draft.id ? 'Modify campaign' : 'New campaign'}</Txt>
          <Input label="Campaign / offer title" value={draft.title} onChangeText={(v) => update('title', v)} placeholder="e.g. Festive stitching offer" />
          <Input label="Coupon code" value={draft.code} onChangeText={(v) => update('code', v.toUpperCase())} placeholder="FESTIVE20" />
          <Input label="Description" value={draft.description} onChangeText={(v) => update('description', v)} placeholder="Customer-facing offer summary" />
          <View style={{ marginBottom: 12 }}>
            <Txt style={{ fontSize: 11, color: ink(0.65), marginBottom: 7 }}>Campaign type</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
              {(['Offer', 'Coupon', 'Reward campaign'] as Campaign['type'][]).map((t) => <Button key={t} variant={draft.type === t ? 'gold' : 'outline'} onPress={() => update('type', t)}>{t}</Button>)}
            </View>
          </View>
          <Input label="Valid until (YYYY-MM-DD)" value={draft.validUntil} onChangeText={(v) => update('validUntil', v)} placeholder="2027-12-31" />
          <Input label="Terms & conditions" value={draft.terms} onChangeText={(v) => update('terms', v)} placeholder="Minimum order, eligible products, limits..." multiline />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <Txt style={{ fontWeight: '600' }}>Active</Txt>
            <Switch value={draft.active} onValueChange={(v) => update('active', v)} trackColor={{ true: C.gold }} />
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}><Button fullWidth onPress={save}>Save campaign</Button></View>
            <View style={{ flex: 1 }}><Button fullWidth variant="outline" onPress={() => setDraft(null)}>Cancel</Button></View>
          </View>
        </Card>
      )}

      <Txt display style={{ fontSize: 19, fontWeight: '600', marginBottom: 10 }}>Existing campaigns ({items.length})</Txt>
      {items.map((item) => (
        <Card key={item.id} style={{ marginBottom: 10, gap: 9 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Txt style={{ fontSize: 14, fontWeight: '700', flex: 1 }}>{item.title}</Txt>
            <Badge tone={item.active ? 'gold' : 'blush'}>{item.active ? 'Active' : 'Inactive'}</Badge>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
            <Tag size={14} color={C.goldDark} />
            <Txt style={{ fontSize: 12, fontWeight: '700', letterSpacing: 1 }}>{item.code}</Txt>
            <Badge tone="royal">{item.type}</Badge>
          </View>
          <Txt style={{ color: ink(0.58), fontSize: 12 }}>{item.description}</Txt>
          <Txt style={{ color: ink(0.5), fontSize: 11 }}>Valid until: {item.validUntil || 'Not specified'}</Txt>
          <Txt style={{ color: ink(0.55), fontSize: 11, lineHeight: 16 }}>Terms: {item.terms || 'No terms added.'}</Txt>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
              <Txt style={{ fontSize: 11, fontWeight: '600' }}>Activate</Txt>
              <Switch value={item.active} onValueChange={(v) => setItems((p) => p.map((x) => x.id === item.id ? { ...x, active: v } : x))} trackColor={{ true: C.gold }} />
            </View>
            <View style={{ flexDirection: 'row', gap: 14 }}>
              <Pressable onPress={() => setDraft({ ...item })} hitSlop={8}><Pencil size={17} color={C.royal} /></Pressable>
              <Pressable onPress={() => remove(item.id)} hitSlop={8}><Trash2 size={17} color={C.blush} /></Pressable>
            </View>
          </View>
        </Card>
      ))}
    </Page>
  );
}
