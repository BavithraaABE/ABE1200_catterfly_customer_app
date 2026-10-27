import React, { useState } from 'react';
import * as Clipboard from 'expo-clipboard';
import { Copy, Gift, Users } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { Page } from '../components/layout';
import { useReferral } from '../contexts/ReferralContext';
import { useLanguage } from '../contexts/LanguageContext';
import { C, ink, roy } from '../theme';
import { Badge, Button, Card, Field, Sheen, Silk, Txt } from '../ui';

function toneFor(status: string): 'gold' | 'royal' | 'blush' {
  if (status === 'Reward Earned') return 'gold';
  if (status === 'Joined') return 'royal';
  return 'blush';
}

export default function Referral() {
  const { code, totalEarned, history, sendInvite } = useReferral();
  const { t } = useLanguage();
  const [name, setName] = useState('');
  const [copied, setCopied] = useState(false);

  const copyCode = async () => {
    await Clipboard.setStringAsync(code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <Page title={t('referEarn')} contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32 }}>
      <Silk style={{ borderRadius: 20, padding: 20, alignItems: 'center' }}>
        <Sheen />
        <Gift size={24} color={C.goldLight} />
        <Txt display style={{ color: '#fdf6ec', fontSize: 17, marginTop: 8 }}>{t('referralGiveGet')}</Txt>
        <Txt style={{ color: 'rgba(253,246,236,0.6)', fontSize: 12, marginTop: 4 }}>{t('referralInviteSubtitle')}</Txt>
        <View style={{ marginTop: 16, alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.95)', paddingHorizontal: 16, paddingVertical: 10 }}>
          <Txt style={{ color: C.royalDark, fontWeight: '700', letterSpacing: 2, fontSize: 14 }}>{code}</Txt>
          <Pressable onPress={copyCode} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <Copy size={13} color={C.goldDark} />
            <Txt style={{ fontSize: 12, fontWeight: '600', color: C.goldDark }}>{copied ? t('referralCopied') : t('referralCopy')}</Txt>
          </Pressable>
        </View>
      </Silk>

      <View style={{ flexDirection: 'row', gap: 12, marginTop: 16 }}>
        <Card style={{ flex: 1, alignItems: 'center' }}>
          <Users size={16} color={C.goldDark} />
          <Txt style={{ fontSize: 18, fontWeight: '600', marginTop: 4 }}>{history.length}</Txt>
          <Txt style={{ fontSize: 11, color: ink(0.5) }}>{t('referralFriendsInvited')}</Txt>
        </Card>
        <Card style={{ flex: 1, alignItems: 'center' }}>
          <Gift size={16} color={C.goldDark} />
          <Txt style={{ fontSize: 18, fontWeight: '600', marginTop: 4 }}>₹{totalEarned}</Txt>
          <Txt style={{ fontSize: 11, color: ink(0.5) }}>{t('referralRewardsEarned')}</Txt>
        </Card>
      </View>

      <View style={{ flexDirection: 'row', gap: 8, marginTop: 24 }}>
        <View style={{ flex: 1 }}>
          <Field value={name} onChangeText={setName} placeholder={t('referralFriendNamePlaceholder')} />
        </View>
        <Button
          onPress={() => {
            if (name.trim()) {
              sendInvite(name.trim());
              setName('');
            }
          }}
        >
          {t('referralInviteButton')}
        </Button>
      </View>

      <Txt style={{ fontSize: 12, color: ink(0.5), marginTop: 24, marginBottom: 8 }}>{t('referralHistory')}</Txt>
      <View style={{ gap: 8 }}>
        {history.map((h, i) => (
          <Card key={i} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Txt style={{ fontSize: 14 }}>{h.name}</Txt>
            <Badge tone={toneFor(h.status)}>{h.status}</Badge>
          </Card>
        ))}
      </View>
    </Page>
  );
}
void roy;
