import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useToast } from '../components/Toast';
import { APP_VERSION, FEEDBACK_URL } from '../config';
import { haptics } from '../feedback';
import { useMe, useStore } from '../store';
import { colors, fonts, radius } from '../theme';

function Row({ icon, label, detail, onPress, danger }: { icon: keyof typeof Ionicons.glyphMap; label: string; detail?: string; onPress?: () => void; danger?: boolean }) {
  return (
    <Pressable style={styles.row} onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : 'text'}>
      <Ionicons name={icon} size={20} color={danger ? '#B3261E' : colors.iris700} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowLabel, danger && { color: '#B3261E' }]}>{label}</Text>
        {detail ? <Text style={styles.rowDetail}>{detail}</Text> : null}
      </View>
      {onPress ? <Ionicons name="chevron-forward" size={18} color={colors.muted} /> : null}
    </Pressable>
  );
}

export default function Settings() {
  const { email, signOut, deleteAccount, sendSignInLink } = useStore();
  const meUser = useMe();
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [needsFreshSignIn, setNeedsFreshSignIn] = useState(false);

  const remove = async () => {
    setDeleting(true);
    try {
      const result = await deleteAccount();
      if (result === 'needs-recent-sign-in') {
        setNeedsFreshSignIn(true);
        return;
      }
      haptics.warning();
      toast({ message: 'Your account and everything in it were deleted.', icon: 'trash-outline' });
    } catch {
      toast({ message: 'Couldn’t delete your account. Check your connection and try again.', icon: 'alert-circle-outline' });
    } finally {
      setDeleting(false);
    }
  };

  const reSignIn = async () => {
    try {
      await sendSignInLink(email);
      await signOut();
      toast({ message: `Sign-in link sent to ${email}. Open it, then come back to Settings to delete.`, icon: 'mail-outline' });
    } catch {
      toast({ message: 'Couldn’t send the link. Try again.', icon: 'alert-circle-outline' });
    }
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.iris50 }} contentContainerStyle={{ padding: 16, gap: 18 }}>
      <View style={styles.card}>
        <Text style={styles.heading}>Account</Text>
        <Row icon="person-circle-outline" label={meUser ? `${meUser.name} (@${meUser.handle})` : 'Your profile'} detail={email} onPress={() => router.push('/edit-profile')} />
        <Row icon="log-out-outline" label="Sign out" onPress={() => signOut()} />
      </View>

      <View style={styles.card}>
        <Text style={styles.heading}>Beta</Text>
        <Row
          icon="chatbubble-ellipses-outline"
          label="Send feedback"
          detail={FEEDBACK_URL ? 'Tell us what works and what doesn’t' : 'Take a screenshot in TestFlight, or open TestFlight and tap “Send Beta Feedback”'}
          onPress={FEEDBACK_URL ? () => Linking.openURL(FEEDBACK_URL) : undefined}
        />
        <Row icon="information-circle-outline" label="Version" detail={`Iris ${APP_VERSION} (beta)`} />
      </View>

      <View style={styles.card}>
        <Text style={styles.heading}>Privacy</Text>
        <Row icon="shield-checkmark-outline" label="Privacy policy" onPress={() => router.push('/privacy')} />
        <Text style={styles.note}>Your profile, visits and photos are visible to people signed in to Iris.</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.heading}>Delete account</Text>
        {!confirming ? (
          <Row icon="trash-outline" label="Delete my account" detail="Deletes your profile, visits, photos, comments and follows" onPress={() => setConfirming(true)} danger />
        ) : needsFreshSignIn ? (
          <View style={styles.confirm}>
            <Text style={styles.confirmText}>For your security, sign in again first. We’ll email you a link; open it, then come back here to finish.</Text>
            <Pressable style={[styles.btn, { backgroundColor: colors.iris700, borderColor: colors.iris700 }]} onPress={reSignIn} accessibilityRole="button">
              <Text style={[styles.btnText, { color: colors.white }]}>Email me a sign-in link</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.confirm}>
            <Text style={styles.confirmText}>Delete your account and everything in it: your profile, visits, photos, comments, reactions and follows? This can’t be undone.</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable style={[styles.btn, { borderColor: colors.line }]} onPress={() => setConfirming(false)} accessibilityRole="button">
                <Text style={[styles.btnText, { color: colors.ink }]}>Keep my account</Text>
              </Pressable>
              <Pressable style={[styles.btn, { backgroundColor: '#B3261E', borderColor: '#B3261E' }]} onPress={remove} disabled={deleting} accessibilityRole="button">
                {deleting ? <ActivityIndicator color={colors.white} /> : <Text style={[styles.btnText, { color: colors.white }]}>Delete</Text>}
              </Pressable>
            </View>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.white, borderRadius: radius.lg, padding: 6, borderWidth: 1, borderColor: colors.line },
  heading: { fontFamily: fonts.serif, fontWeight: '700', fontSize: 17, color: colors.ink, paddingHorizontal: 12, paddingTop: 10, paddingBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 12, minHeight: 48 },
  rowLabel: { fontWeight: '700', color: colors.ink, fontSize: 15 },
  rowDetail: { color: colors.muted, fontSize: 13, marginTop: 2 },
  note: { color: colors.muted, fontSize: 13, paddingHorizontal: 12, paddingBottom: 12 },
  confirm: { padding: 12, gap: 12 },
  confirmText: { color: colors.ink, fontSize: 15, lineHeight: 21 },
  btn: { flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: radius.pill, borderWidth: 1.5, minHeight: 44 },
  btnText: { fontWeight: '800' },
});
