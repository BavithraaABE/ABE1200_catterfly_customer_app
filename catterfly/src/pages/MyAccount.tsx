// LOCATION: src/pages/MyAccount.tsx (NEW FILE)
// Customer account details. Password changes use the existing ChangePassword screen.
import React, { useEffect, useState } from 'react';
import { LockKeyhole, Mail, Phone, UserRound, ChevronRight, Pencil, ShieldCheck, MapPin } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { Page } from '../components/layout';
import { useUser } from '../contexts/UserContext';
import { useNavigate } from '../nav/router';
import { C, ink, gld } from '../theme';
import { Button, Card, Field, Txt } from '../ui';

export default function MyAccount() {
  const { user, updateUser } = useUser();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [email, setEmail] = useState(user?.email ?? '');

  useEffect(() => {
    setName(user?.name ?? '');
    setPhone(user?.phone ?? '');
    setEmail(user?.email ?? '');
  }, [user?.name, user?.phone, user?.email]);

  const save = () => {
    updateUser({ name: name.trim(), phone: phone.trim(), email: email.trim() });
    setEditing(false);
  };

  const Detail = ({ icon: Icon, label, value }: { icon: any; label: string; value?: string | null }) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13 }}>
      <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: gld(0.12), alignItems: 'center', justifyContent: 'center' }}><Icon size={17} color={C.goldDark} /></View>
      <View style={{ flex: 1 }}><Txt style={{ fontSize: 11, color: ink(0.48), marginBottom: 3 }}>{label}</Txt><Txt style={{ fontSize: 14, fontWeight: '600' }}>{value?.trim() || 'Not added yet'}</Txt></View>
    </View>
  );

  return (
    <Page title="My Account" contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32 }}>
      <Card style={{ padding: 16, marginBottom: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <View><Txt display style={{ fontSize: 18, fontWeight: '600' }}>Personal details</Txt><Txt style={{ fontSize: 11, color: ink(0.48), marginTop: 3 }}>Manage your account information</Txt></View>
          <Pressable onPress={() => setEditing((v) => !v)} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, padding: 8 }}><Pencil size={14} color={C.goldDark} /><Txt style={{ color: C.goldDark, fontSize: 12, fontWeight: '600' }}>{editing ? 'Cancel' : 'Edit'}</Txt></Pressable>
        </View>
        {editing ? (
          <View style={{ gap: 12, marginTop: 10 }}>
            <Txt style={{ fontSize: 11, color: ink(0.55) }}>Full name</Txt><Field value={name} onChangeText={setName} placeholder="Enter your name" />
            <Txt style={{ fontSize: 11, color: ink(0.55) }}>Mobile number</Txt><Field value={phone} onChangeText={setPhone} placeholder="Enter mobile number" keyboardType="phone-pad" />
            <Txt style={{ fontSize: 11, color: ink(0.55) }}>Email ID</Txt><Field value={email} onChangeText={setEmail} placeholder="Enter email address" keyboardType="email-address" autoCapitalize="none" />
            <Button fullWidth onPress={save} disabled={!name.trim()}>Save changes</Button>
            <Txt style={{ fontSize: 10, color: ink(0.45) }}>Changes here update your app profile. Mobile/email verification and server account synchronisation require the authentication backend.</Txt>
          </View>
        ) : (
          <>
            <Detail icon={UserRound} label="Name" value={user?.name} />
            <View style={{ height: 1, backgroundColor: gld(0.12) }} /><Detail icon={Phone} label="Mobile number" value={user?.phone} />
            <View style={{ height: 1, backgroundColor: gld(0.12) }} /><Detail icon={Mail} label="Email ID" value={user?.email} />
          </>
        )}
      </Card>


      <Card style={{ padding: 16, marginBottom: 16 }}>
        <Pressable onPress={() => navigate('/addresses')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: gld(0.12), alignItems: 'center', justifyContent: 'center' }}>
            <MapPin size={17} color={C.goldDark} />
          </View>
          <View style={{ flex: 1 }}>
            <Txt style={{ fontSize: 14, fontWeight: '600' }}>My Addresses</Txt>
            <Txt style={{ fontSize: 11, color: ink(0.48), marginTop: 3 }}>Add, edit, delete or set your default address</Txt>
          </View>
          <ChevronRight size={16} color={ink(0.35)} />
        </Pressable>
      </Card>

      <Card style={{ padding: 16, gap: 4 }}>
        <Txt display style={{ fontSize: 18, fontWeight: '600', marginBottom: 4 }}>Security & authentication</Txt>
        <Pressable onPress={() => navigate('/change-password')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}>
          <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: gld(0.12), alignItems: 'center', justifyContent: 'center' }}><LockKeyhole size={17} color={C.goldDark} /></View>
          <View style={{ flex: 1 }}><Txt style={{ fontSize: 14, fontWeight: '600' }}>Change password</Txt><Txt style={{ fontSize: 11, color: ink(0.48), marginTop: 3 }}>Update your sign-in password</Txt></View><ChevronRight size={16} color={ink(0.35)} />
        </Pressable>
        <View style={{ height: 1, backgroundColor: gld(0.12) }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}>
          <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: gld(0.12), alignItems: 'center', justifyContent: 'center' }}><ShieldCheck size={17} color={C.goldDark} /></View>
          <View style={{ flex: 1 }}><Txt style={{ fontSize: 14, fontWeight: '600' }}>OTP authentication</Txt><Txt style={{ fontSize: 11, color: ink(0.48), marginTop: 3 }}>Sign-in verification is managed by your login method</Txt></View>
        </View>
      </Card>
    </Page>
  );
}
