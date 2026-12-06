// LOCATION: src/pages/privacy/PrivacyContact.tsx   (NEW file)  — route /privacy-centre/contact
// (12) Contact Privacy Team: the privacy contact and the grievance route. Values come from LEGAL (src/data/legalPolicies.ts).
import React from 'react';
import { Linking, Pressable, View } from 'react-native';
import { ChevronRight, Mail, MapPin, Phone, Scale, UserRound } from 'lucide-react-native';
import { Page } from '../../components/layout';
import { CARD, Label, Notice } from '../../components/privacyParts';
import { usePrivacy } from '../../contexts/PrivacyContext';
import { callUs } from '../../data/contact';
import { LEGAL } from '../../data/legalPolicies';
import { isPlaceholder, privacyMailTo } from '../../lib/privacy';
import { useNavigate } from '../../nav/router';
import { C, gld, ink } from '../../theme';
import { Button, Txt } from '../../ui';

function Line({ icon: Icon, label, value, onPress }: { icon: any; label: string; value: string; onPress?: () => void }) {
  const body = (
    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 10 }}>
      <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: gld(0.12), alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={15} color={C.goldDark} />
      </View>
      <View style={{ flex: 1 }}>
        <Txt style={{ fontSize: 10.5, color: ink(0.5) }}>{label}</Txt>
        <Txt style={{ fontSize: 12.5, fontWeight: '500', color: onPress ? C.goldDark : C.royalDark }}>{value}</Txt>
      </View>
    </View>
  );
  return onPress ? <Pressable onPress={onPress} accessibilityRole="link" accessibilityLabel={`${label}: ${value}`}>{body}</Pressable> : body;
}

export default function PrivacyContact() {
  const navigate = useNavigate();
  const { customerId } = usePrivacy();
  const mail = (to: string, subject: string) => () => Linking.openURL(`mailto:${to}?subject=${encodeURIComponent(subject)}`).catch(() => {});
  const privacyTo = privacyMailTo();
  const grievanceTo = isPlaceholder(LEGAL.grievanceEmail) ? LEGAL.supportEmail : LEGAL.grievanceEmail;

  return (
    <Page title="Contact the privacy team" contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 40, gap: 16 }}>
      <View style={CARD}>
        <Label>Privacy contact</Label>
        <Line icon={UserRound} label="Name and role" value={LEGAL.privacyContact} />
        <Line icon={Mail} label="Email" value={LEGAL.privacyEmail} onPress={mail(privacyTo, `Privacy query${customerId ? ` – ${customerId}` : ''}`)} />
        {isPlaceholder(LEGAL.privacyEmail) ? <Txt style={{ fontSize: 10.5, color: ink(0.45) }}>The privacy mailbox has not been published yet. The button below writes to customer care, who pass it to the privacy team.</Txt> : null}
        <View style={{ marginTop: 10 }}>
          <Button fullWidth onPress={mail(privacyTo, `Privacy query${customerId ? ` – ${customerId}` : ''}`)}>Email the privacy team</Button>
        </View>
      </View>

      <View style={CARD}>
        <Label>Grievance route</Label>
        <Line icon={Scale} label="Grievance Officer" value={LEGAL.grievanceOfficer} />
        <Line icon={Mail} label="Email" value={LEGAL.grievanceEmail} onPress={mail(grievanceTo, `Grievance${customerId ? ` – ${customerId}` : ''}`)} />
        <Txt style={{ fontSize: 11.5, lineHeight: 18, color: ink(0.6), marginTop: 4 }}>
          We acknowledge a complaint within {LEGAL.ackDays} and aim to resolve it within {LEGAL.resolveDays}. The quickest way is the in-app form, which gives you a reference you can track.
        </Txt>
        <View style={{ marginTop: 10, gap: 10 }}>
          <Button fullWidth variant="outline" onPress={() => navigate('/privacy-centre/grievance')}>Make a privacy complaint</Button>
          <Pressable onPress={() => navigate('/legal/grievance-redressal')} accessibilityRole="link" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <Txt style={{ fontSize: 12.5, fontWeight: '600', color: C.goldDark }}>How complaints are handled</Txt>
            <ChevronRight size={14} color={C.goldDark} />
          </Pressable>
        </View>
      </View>

      <View style={CARD}>
        <Label>Customer care</Label>
        <Line icon={Phone} label={`Phone (${LEGAL.customerCareHours})`} value={LEGAL.supportPhone} onPress={callUs} />
        <Line icon={Mail} label="Email" value={LEGAL.supportEmail} onPress={mail(LEGAL.supportEmail, 'Help with my account')} />
        <Line icon={MapPin} label={LEGAL.legalName} value={LEGAL.address} />
      </View>

      <Notice>You can also approach a consumer commission or, for personal data matters, the Data Protection Board where that applies. These routes stay open whether or not you use ours first.</Notice>
    </Page>
  );
}