import { signInAnonymously } from 'firebase/auth';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';

import { AccountForm } from '../components/AccountForm';
import { ProfileForm } from '../components/ProfileForm';
import { didLogOut, rememberLogOut } from '../deviceNotes';
import { auth } from '../firebase';
import { useStore } from '../store';
import { colors, fonts, radius } from '../theme';

/**
 * New visitors go straight in: Iris makes an account for this device and asks for a name and @handle.
 * Members who added an email and password can log in instead, and see that first after logging out here.
 */
export default function Onboarding() {
  const { status } = useStore();
  const [signingIn, setSigningIn] = useState<boolean>();
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    didLogOut().catch(() => false).then((out) => setSigningIn((now) => now ?? out));
  }, []);

  useEffect(() => {
    if (status !== 'signedOut' || signingIn !== false) return;
    signInAnonymously(auth).catch(() => setFailed(true));
  }, [status, signingIn, attempt]);

  if (signingIn && (status === 'signedOut' || status === 'needsProfile')) {
    return (
      <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" style={{ backgroundColor: colors.iris50 }}
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 16 }}>
        <AccountForm mode="login" onDone={() => rememberLogOut(false).catch(() => {})}
          onCancel={() => { rememberLogOut(false).catch(() => {}); setSigningIn(false); }} />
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
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginHorizontal: 20, marginTop: 10, padding: 12, borderRadius: radius.md, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line }}>
        <Text style={{ color: colors.ink, fontSize: 15, flex: 1 }}>Already have an account?</Text>
        <Pressable onPress={() => setSigningIn(true)} accessibilityRole="button"
          style={{ minHeight: 44, paddingHorizontal: 20, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.iris700, justifyContent: 'center' }}>
          <Text style={{ color: colors.iris700, fontWeight: '800', fontSize: 15 }}>Log in</Text>
        </Pressable>
      </View>
      {/* The root layout sends you on (to an invite link, say) once the profile exists. */}
      <ProfileForm submitLabel="Start using Iris" onSaved={() => {}} />
    </View>
  );
}
