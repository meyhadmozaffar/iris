import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { useStore } from '../store';
import { colors, fonts, noWebOutline, radius } from '../theme';

/** Where the emailed sign-in link lands. Finishes signing in, then the app moves on by itself. */
export default function FinishSignIn() {
  const { finishSignIn, isSignInLink, status } = useStore();
  const [state, setState] = useState<'working' | 'needEmail' | 'bad' | 'error'>('working');
  const [email, setEmail] = useState('');
  const link = Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.href : '';

  const attempt = async (address?: string) => {
    setState('working');
    try {
      const done = await finishSignIn(link, address);
      if (!done) setState('needEmail');
    } catch {
      setState('error');
    }
  };

  useEffect(() => {
    if (status === 'signedIn' || status === 'needsProfile') return;
    if (!link || !isSignInLink(link)) return setState('bad');
    attempt();
    // Runs once for the link this page opened with.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={styles.page}>
      {state === 'working' && (
        <>
          <ActivityIndicator size="large" color={colors.iris600} />
          <Text style={styles.p}>Signing you in…</Text>
        </>
      )}
      {state === 'needEmail' && (
        <>
          <Text style={styles.h}>Confirm your email</Text>
          <Text style={styles.p}>You opened the link on a different device or browser. Enter the email address you used, to finish signing in.</Text>
          <TextInput value={email} onChangeText={setEmail} placeholder="you@example.com" placeholderTextColor={colors.muted} keyboardType="email-address" autoCapitalize="none" style={styles.input} accessibilityLabel="Email address" />
          <Pressable onPress={() => attempt(email.trim())} style={styles.btn} accessibilityRole="button">
            <Text style={styles.btnText}>Sign in</Text>
          </Pressable>
        </>
      )}
      {(state === 'bad' || state === 'error') && (
        <>
          <Text style={styles.h}>{state === 'bad' ? 'This link doesn’t work' : 'That link has expired'}</Text>
          <Text style={styles.p}>Sign-in links work once and expire after a while. Ask for a new one.</Text>
          <Pressable onPress={() => router.replace('/welcome')} style={styles.btn} accessibilityRole="button">
            <Text style={styles.btnText}>Get a new link</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.iris50, padding: 24, justifyContent: 'center', gap: 14 },
  h: { fontFamily: fonts.serif, fontSize: 24, fontWeight: '700', color: colors.ink },
  p: { color: colors.muted, fontSize: 15, lineHeight: 21, textAlign: 'left' },
  input: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 13, fontSize: 16, color: colors.ink, ...noWebOutline },
  btn: { backgroundColor: colors.iris700, borderRadius: radius.pill, paddingVertical: 15, alignItems: 'center' },
  btnText: { color: colors.white, fontWeight: '800', fontSize: 16 },
});
