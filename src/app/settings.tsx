import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { AccountForm } from '../components/AccountForm';
import { auth } from '../firebase';
import { useToast } from '../components/Toast';
import { APP_VERSION, FEEDBACK_URL, NAME_ARTWORKS } from '../config';
import { haptics } from '../feedback';
import { useNamingChoice } from '../hooks/useNamingChoice';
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
  const { deleteAccount } = useStore();
  const meUser = useMe();
  const toast = useToast();
  const [naming, setNaming] = useNamingChoice();
  const [linking, setLinking] = useState(false);
  const [checking, setChecking] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const remove = async () => {
    setDeleting(true);
    try {
      await deleteAccount();
      haptics.warning();
      toast({ message: 'Account deleted. Shared exhibitions remain in the catalog.', icon: 'trash-outline' });
    } catch {
      toast({ message: 'Deletion hasn’t finished. Wait for any saves and retry.', icon: 'alert-circle-outline' });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" style={{ flex: 1, backgroundColor: colors.iris50 }} contentContainerStyle={{ padding: 16, gap: 18 }}>
      <View style={styles.card}>
        <Text style={styles.heading}>Account</Text>
        <Row icon="person-circle-outline" label={meUser ? `${meUser.name} (@${meUser.handle})` : 'Your profile'} onPress={() => router.push('/edit-profile')} />
        {auth.currentUser?.email ? (
          <Row icon="mail-outline" label="Sign-in email" detail={auth.currentUser.email} />
        ) : linking ? (
          <AccountForm mode="link" onCancel={() => setLinking(false)} onDone={() => {
            setLinking(false);
            toast({ message: 'You can now sign in on other devices.', icon: 'checkmark-circle-outline' });
          }} />
        ) : (
          <Row icon="key-outline" label="Add a sign-in" detail="Keep this profile if you switch phones or reinstall Iris." onPress={confirming ? undefined : () => setLinking(true)} />
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.heading}>Beta</Text>
        <Row
          icon="chatbubble-ellipses-outline"
          label="Send feedback"
          detail={FEEDBACK_URL ? undefined : 'Open TestFlight and tap “Send Beta Feedback”'}
          onPress={FEEDBACK_URL ? () => Linking.openURL(FEEDBACK_URL) : undefined}
        />
        <Row icon="information-circle-outline" label="Version" detail={`Iris ${APP_VERSION} (beta)`} />
      </View>

      <View style={styles.card}>
        <Text style={styles.heading}>Privacy</Text>
        <Row icon="shield-checkmark-outline" label="Privacy policy" onPress={() => router.push('/privacy')} />
        {NAME_ARTWORKS && (
          <View style={styles.row}>
            <Ionicons name="sparkles-outline" size={20} color={colors.iris700} />
            <View style={{ flex: 1 }}>
              <Text style={styles.rowLabel}>Name the art in my photos</Text>
              <Text style={styles.rowDetail}>Sends photos you add to a visit to Claude, an AI service made by Anthropic, to suggest the title and artist.</Text>
            </View>
            <Switch value={naming === 'yes'} onValueChange={(on) => setNaming(on ? 'yes' : 'no')} trackColor={{ true: colors.iris600 }} thumbColor={colors.white} {...{ activeThumbColor: colors.white }} accessibilityLabel="Name the art in my photos" />
          </View>
        )}
        <Text style={styles.note}>Your profile, visits, comments and follows are visible to everyone using Iris.</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.heading}>Delete account</Text>
        {checking ? (
          <AccountForm mode="reauth" onCancel={() => setChecking(false)} onDone={remove} />
        ) : !confirming ? (
          <Row icon="trash-outline" label="Delete my account" detail="Deletes your profile, visits, comments and follows" onPress={linking ? undefined : () => setConfirming(true)} danger />
        ) : (
          <View style={styles.confirm}>
            <Text style={styles.confirmText}>Delete your account and everything in it: your profile, visits, comments, reactions and follows? Shows you added stay in the catalog without your account attached. This can’t be undone.</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable style={[styles.btn, { borderColor: colors.line }]} onPress={() => setConfirming(false)} accessibilityRole="button">
                <Text style={[styles.btnText, { color: colors.ink }]}>Keep my account</Text>
              </Pressable>
              <Pressable style={[styles.btn, { backgroundColor: '#B3261E', borderColor: '#B3261E' }]} onPress={() => auth.currentUser?.email ? setChecking(true) : remove()} disabled={deleting} accessibilityRole="button">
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
