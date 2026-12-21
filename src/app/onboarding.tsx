import { signOut } from 'firebase/auth';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { AccountForm } from '../components/AccountForm';
import { ProfileForm } from '../components/ProfileForm';
import { auth } from '../firebase';
import { useStore } from '../store';
import { colors, fonts } from '../theme';

export default function Onboarding() {
  const { status } = useStore();
  const [mode, setMode] = useState<'login' | 'create'>('login');

  if (status === 'signedOut') {
    return (
      <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 16 }}>
        <AccountForm key={mode} mode={mode} onCancel={() => setMode(mode === 'login' ? 'create' : 'login')} />
      </ScrollView>
    );
  }
  if (status !== 'needsProfile') return null;
  return (
    <View style={{ flex: 1, backgroundColor: colors.iris50 }}>
      <Text style={{ fontFamily: fonts.serif, fontSize: 28, fontWeight: '700', color: colors.ink, paddingHorizontal: 20, paddingTop: 12 }}>Create your profile</Text>
      <ProfileForm submitLabel="Start using Iris" onSaved={() => {}} onBack={() => signOut(auth)} />
    </View>
  );
}
