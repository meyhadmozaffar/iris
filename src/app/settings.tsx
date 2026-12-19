import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useToast } from '../components/Toast';
import { APP_VERSION, FEEDBACK_URL } from '../config';
import { haptics } from '../feedback';
import { useStore } from '../store';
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
  const { resetAll } = useStore();
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);

  const reset = async () => {
    try {
      await resetAll();
    } catch {
      toast({ message: 'Could not finish deleting data. Please retry.' });
      return;
    }
    setConfirming(false);
    haptics.warning();
    toast({ message: 'Demo data restored', icon: 'refresh' });
    router.replace('/');
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.iris50 }} contentContainerStyle={{ padding: 16, gap: 18 }}>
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
        <Text style={styles.note}>Everything you log stays on this phone during the beta. Nothing is uploaded.</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.heading}>Data</Text>
        {!confirming ? (
          <Row icon="refresh" label="Reset demo data" detail="Removes your visits, banner and wall layout" onPress={() => setConfirming(true)} danger />
        ) : (
          <View style={styles.confirm}>
            <Text style={styles.confirmText}>Delete everything you’ve added and start over? This can’t be undone.</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable style={[styles.btn, { borderColor: colors.line }]} onPress={() => setConfirming(false)} accessibilityRole="button">
                <Text style={[styles.btnText, { color: colors.ink }]}>Keep my data</Text>
              </Pressable>
              <Pressable style={[styles.btn, { backgroundColor: '#B3261E', borderColor: '#B3261E' }]} onPress={reset} accessibilityRole="button">
                <Text style={[styles.btnText, { color: colors.white }]}>Reset</Text>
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
