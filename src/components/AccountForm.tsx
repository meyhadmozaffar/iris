import { sendPasswordResetEmail, signInAnonymously } from 'firebase/auth';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { auth } from '../firebase';
import { type AccountMode, authenticate } from '../firebase/accounts';
import { colors, fonts, radius } from '../theme';

const labels = { login: 'Log in', create: 'Create account', link: 'Save your account', reauth: 'Confirm deletion' };

function message(error: unknown, mode: AccountMode) {
  const code = error && typeof error === 'object' && 'code' in error ? error.code : '';
  switch (code) {
    case 'auth/email-already-in-use':
    case 'auth/credential-already-in-use': return mode === 'link'
      ? 'That email already has an Iris account. To open it here, log out below, then log in with that email.'
      : 'That email already has an account. Log in instead.';
    case 'auth/invalid-email': return 'Enter a valid email address.';
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password': return 'Check your email and password and try again.';
    case 'auth/weak-password':
    case 'auth/password-does-not-meet-requirements': return 'Choose a stronger password with at least 6 characters.';
    case 'auth/too-many-requests': return 'Too many attempts. Please try again later.';
    case 'auth/operation-not-allowed': return 'This sign-in method isn’t enabled yet.';
    default: return 'Couldn’t finish. Check your connection and try again.';
  }
}

export function AccountForm({ mode, onDone, onCancel }: {
  mode: AccountMode;
  onDone?: () => void;
  onCancel?: () => void;
}) {
  const [email, setEmail] = useState(mode === 'reauth' ? auth.currentUser?.email ?? '' : '');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const newPassword = mode === 'create' || mode === 'link';

  async function submit(action: 'submit' | 'reset' | 'guest') {
    if (busy) return;
    if (action !== 'guest' && !email.trim()) return setNotice('Enter your email address.');
    if (action === 'submit' && !password) return setNotice('Enter your password.');
    setNotice('');
    setBusy(true);
    try {
      if (action === 'reset') {
        await sendPasswordResetEmail(auth, email.trim());
        setNotice('If that email has an account, check your inbox for a reset link.');
      } else if (action === 'guest') {
        await signInAnonymously(auth);
      } else {
        await authenticate(auth, mode, email, password);
        onDone?.();
      }
    } catch (error) {
      setNotice(message(error, mode));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.form}>
      <Text style={styles.title}>{labels[mode]}</Text>
      {mode === 'link' && <Text style={styles.hint}>Add an email and password, and you can log back in on any phone or browser.</Text>}
      {mode === 'reauth' && <Text style={styles.hint}>Enter your password to finish permanently deleting your account.</Text>}
      <TextInput style={styles.input} accessibilityLabel="Email" placeholder="Email" placeholderTextColor={colors.muted}
        value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} autoComplete="email"
        keyboardType="email-address" editable={!busy && mode !== 'reauth'} />
      <TextInput style={styles.input} accessibilityLabel="Password" placeholder={newPassword ? 'Password (6+ characters)' : 'Password'}
        placeholderTextColor={colors.muted} value={password} onChangeText={setPassword} secureTextEntry
        autoComplete={newPassword ? 'new-password' : 'current-password'} editable={!busy}
        returnKeyType="done" onSubmitEditing={() => submit('submit')} />
      {!!notice && <Text accessibilityRole="alert" style={styles.hint}>{notice}</Text>}
      <Pressable accessibilityRole="button" disabled={busy} style={[styles.button, styles.primary]} onPress={() => submit('submit')}>
        {busy ? <ActivityIndicator color={colors.white} /> : <Text style={styles.label}>{labels[mode]}</Text>}
      </Pressable>
      {!newPassword && <Pressable accessibilityRole="button" disabled={busy} style={styles.button} onPress={() => submit('reset')}>
        <Text style={styles.link}>Forgot password?</Text>
      </Pressable>}
      {onCancel && <Pressable accessibilityRole="button" disabled={busy} style={styles.button} onPress={onCancel}>
        <Text style={styles.link}>{mode === 'login' ? 'New to Iris? Create account' : mode === 'create' ? 'Already have an account? Log in' : 'Cancel'}</Text>
      </Pressable>}
      {mode === 'create' && <Pressable accessibilityRole="button" disabled={busy} style={styles.button} onPress={() => submit('guest')}>
        <Text style={styles.link}>Continue on this device only</Text>
      </Pressable>}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { width: '100%', maxWidth: 440, alignSelf: 'center', gap: 10, padding: 12 },
  title: { fontFamily: fonts.serif, fontSize: 26, color: colors.ink, fontWeight: '700' },
  hint: { fontSize: 14, lineHeight: 20, color: colors.muted },
  input: { backgroundColor: colors.white, color: colors.ink, fontSize: 16, padding: 14, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md },
  button: { minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  primary: { backgroundColor: colors.iris700, borderRadius: radius.pill, minHeight: 50 },
  label: { color: colors.white, fontWeight: '800', fontSize: 16 },
  link: { color: colors.iris700, fontWeight: '700', fontSize: 15 },
});
