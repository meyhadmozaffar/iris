import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { isSavingLater, saveLater } from '../deviceNotes';
import { useStore } from '../store';
import { colors, radius } from '../theme';

/** Asks people without an email to add one, since they can't log back in without it. On Home it can be put off for a week. */
export function SaveAccountCard({ canWait }: { canWait?: boolean }) {
  const { guest, me } = useStore();
  const [hidden, setHidden] = useState(!!canWait);
  useEffect(() => {
    if (!canWait || !me) return;
    let active = true;
    isSavingLater(me).catch(() => false).then((later) => { if (active) setHidden(later); });
    return () => { active = false; };
  }, [canWait, me]);
  if (!guest || hidden) return null;
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <Ionicons name="key-outline" size={20} color={colors.iris700} />
        <Text style={styles.title}>Save your account</Text>
      </View>
      <Text style={styles.body}>Your profile only opens on this device right now. Add an email and password so you can always log back in.</Text>
      <View style={styles.actions}>
        <Pressable style={styles.primary} accessibilityRole="button" onPress={() => router.push({ pathname: '/settings', params: { save: '1' } })}>
          <Text style={styles.primaryText}>Add email</Text>
        </Pressable>
        {canWait && (
          <Pressable style={styles.later} accessibilityRole="button" accessibilityLabel="Remind me later to save my account"
            onPress={() => { setHidden(true); saveLater(me).catch(() => {}); }}>
            <Text style={styles.laterText}>Later</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: 16, marginTop: 16, padding: 16, gap: 8, backgroundColor: colors.white, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontWeight: '800', fontSize: 16, color: colors.ink },
  body: { fontSize: 14, lineHeight: 20, color: colors.muted },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  primary: { minHeight: 44, paddingHorizontal: 22, borderRadius: radius.pill, backgroundColor: colors.iris700, justifyContent: 'center' },
  primaryText: { color: colors.white, fontWeight: '800', fontSize: 15 },
  later: { minHeight: 44, paddingHorizontal: 14, justifyContent: 'center' },
  laterText: { color: colors.iris700, fontWeight: '700', fontSize: 15 },
});
