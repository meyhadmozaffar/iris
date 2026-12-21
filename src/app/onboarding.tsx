import { signInAnonymously } from 'firebase/auth';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';

import { AccountForm } from '../components/AccountForm';
import { ProfileForm } from '../components/ProfileForm';
import { auth } from '../firebase';
import { useStore } from '../store';
import { colors, fonts } from '../theme';

/**
 * New visitors go straight in: Iris makes an account for this device and asks for a name and @handle.
 * Members who added an email and password on another device can sign in instead.
 */
export default function Onboarding() {
  const { status } = useStore();
  const [signingIn, setSigningIn] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (status !== 'signedOut' || signingIn) return;
    signInAnonymously(auth).catch(() => setFailed(true));
  }, [status, signingIn, attempt]);

  if (signingIn && (status === 'signedOut' || status === 'needsProfile')) {
    return (
      <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" style={{ backgroundColor: colors.iris50 }}
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 16 }}>
        <AccountForm mode="login" onCancel={() => setSigningIn(false)} />
      </ScrollView>
    );
  }

  if (status === 'signedOut') {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24, backgroundColor: colors.iris50 }}>
        {failed ? (
          <>
            <Text style={{ color: colors.ink, fontSize: 16, textAlign: 'center' }}>Couldn’t reach Iris. Check your connection.</Text>
            <Pressable onPress={() => { setFailed(false); setAttempt((n) => n + 1); }} accessibilityRole="button"
              style={{ backgroundColor: colors.iris700, borderRadius: 999, paddingHorizontal: 22, minHeight: 44, justifyContent: 'center' }}>
              <Text style={{ color: colors.white, fontWeight: '800' }}>Try again</Text>
            </Pressable>
          </>
        ) : (
          <ActivityIndicator size="large" color={colors.iris400} />
        )}
      </View>
    );
  }

  if (status !== 'needsProfile') return null;
  return (
    <View style={{ flex: 1, backgroundColor: colors.iris50 }}>
      <Text style={{ fontFamily: fonts.serif, fontSize: 28, fontWeight: '700', color: colors.ink, paddingHorizontal: 20, paddingTop: 12 }}>Create your profile</Text>
      <Pressable onPress={() => setSigningIn(true)} accessibilityRole="button" style={{ paddingHorizontal: 20, minHeight: 40, justifyContent: 'center' }}>
        <Text style={{ color: colors.iris700, fontWeight: '700', fontSize: 15 }}>Already have an account? Sign in</Text>
      </Pressable>
      {/* The root layout sends you on (to an invite link, say) once the profile exists. */}
      <ProfileForm submitLabel="Start using Iris" onSaved={() => {}} />
    </View>
  );
}
