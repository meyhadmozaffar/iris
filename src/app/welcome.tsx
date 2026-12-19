import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { haptics } from '../feedback';
import { useStore } from '../store';
import { colors, fonts, noWebOutline, radius } from '../theme';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Sign in or sign up, with a link sent by email: no password. */
export default function Welcome() {
  const insets = useSafeAreaInsets();
  const { sendSignInLink } = useStore();
  const [email, setEmail] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const valid = EMAIL.test(email.trim());

  const send = async () => {
    if (!valid || sending) return;
    setSending(true);
    setError('');
    try {
      await sendSignInLink(email.trim());
      haptics.success();
      setSentTo(email.trim());
    } catch {
      setError('Couldn’t send the link. Check the address and your connection, then try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={{ flex: 1, backgroundColor: colors.iris50 }} contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        <LinearGradient colors={[colors.iris900, colors.iris700, colors.iris500]} style={[styles.hero, { paddingTop: insets.top + 48 }]}>
          <View style={styles.logo}>
            <View style={styles.logoBeard} />
          </View>
          <Text style={styles.wordmark}>Iris</Text>
          <Text style={styles.tagline}>Log the art you see. Follow friends. Find your next show.</Text>
        </LinearGradient>

        <View style={styles.card}>
          {!sentTo ? (
            <>
              <Text style={styles.h2}>Sign in or create an account</Text>
              <Text style={styles.p}>Enter your email and we’ll send you a link to sign in. No password needed.</Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                onSubmitEditing={send}
                placeholder="you@example.com"
                placeholderTextColor={colors.muted}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                textContentType="emailAddress"
                autoCorrect={false}
                returnKeyType="send"
                style={styles.input}
                accessibilityLabel="Email address"
              />
              <Pressable onPress={send} disabled={!valid || sending} style={[styles.btn, (!valid || sending) && { opacity: 0.45 }]} accessibilityRole="button">
                {sending ? <ActivityIndicator color={colors.white} /> : <Text style={styles.btnText}>Email me a sign-in link</Text>}
              </Pressable>
              {!!error && <Text style={styles.error}>{error}</Text>}
            </>
          ) : (
            <>
              <Ionicons name="mail-open-outline" size={36} color={colors.iris600} style={{ alignSelf: 'center' }} />
              <Text style={[styles.h2, { textAlign: 'center' }]}>Check your email</Text>
              <Text style={[styles.p, { textAlign: 'center' }]}>
                We sent a sign-in link to <Text style={{ fontWeight: '800', color: colors.ink }}>{sentTo}</Text>. Open it on this device to continue. It can take a minute, and may land in spam.
              </Text>
              <Pressable onPress={send} style={styles.secondary} accessibilityRole="button">
                <Text style={styles.secondaryText}>Send it again</Text>
              </Pressable>
              <Pressable onPress={() => setSentTo('')} style={styles.secondary} accessibilityRole="button">
                <Text style={styles.secondaryText}>Use a different email</Text>
              </Pressable>
            </>
          )}
        </View>

        <Pressable onPress={() => router.push('/privacy')} style={{ padding: 16 }} accessibilityRole="link">
          <Text style={styles.privacy}>Privacy policy</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  hero: { paddingHorizontal: 24, paddingBottom: 64, alignItems: 'center' },
  logo: { width: 56, height: 56, borderRadius: 28, borderTopRightRadius: 8, backgroundColor: colors.iris400, alignItems: 'center', justifyContent: 'center' },
  logoBeard: { width: 10, height: 22, borderRadius: 5, backgroundColor: colors.beard },
  wordmark: { fontFamily: fonts.serif, fontSize: 44, fontWeight: '700', color: colors.white, marginTop: 12 },
  tagline: { color: colors.iris100, fontSize: 16, textAlign: 'center', marginTop: 8, lineHeight: 22, maxWidth: 300 },
  card: { marginTop: -36, marginHorizontal: 16, backgroundColor: colors.white, borderRadius: radius.lg, padding: 20, gap: 12, borderWidth: 1, borderColor: colors.line },
  h2: { fontFamily: fonts.serif, fontSize: 22, fontWeight: '700', color: colors.ink },
  p: { color: colors.muted, fontSize: 15, lineHeight: 21 },
  input: { backgroundColor: colors.iris50, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 13, fontSize: 16, color: colors.ink, ...noWebOutline },
  btn: { backgroundColor: colors.iris700, borderRadius: radius.pill, paddingVertical: 15, alignItems: 'center', minHeight: 50, justifyContent: 'center' },
  btnText: { color: colors.white, fontWeight: '800', fontSize: 16 },
  error: { color: '#B3261E', fontSize: 14 },
  secondary: { alignItems: 'center', minHeight: 44, justifyContent: 'center' },
  secondaryText: { color: colors.iris700, fontWeight: '700' },
  privacy: { color: colors.muted, textAlign: 'center', textDecorationLine: 'underline' },
});
