import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { FeaturedItem } from '../featured';
import { colors, radius } from '../theme';

/** Why a show is in Featured: near the user, matches their taste, or both. */
export function ReasonChips({ item }: { item: FeaturedItem }) {
  const { nearby, closest, because } = item;
  return (
    <>
      {(nearby || closest) && (
        <View style={[styles.reason, styles.near]}>
          <Ionicons name="location" size={11} color={colors.stem} />
          <Text style={[styles.text, { color: colors.stem }]}>{nearby ? 'Near you' : 'Closest to you'}</Text>
        </View>
      )}
      {because && (
        <View style={styles.reason}>
          <Text style={styles.text} numberOfLines={2}>
            💜 {because}
          </Text>
        </View>
      )}
    </>
  );
}

/** Editorial label chip for Our picks. */
export function LabelChip({ label }: { label: string }) {
  return (
    <View style={styles.reason}>
      <Text style={[styles.text, styles.label]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  reason: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: colors.iris100, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill, maxWidth: '100%' },
  near: { backgroundColor: '#E3EFE6' },
  text: { fontSize: 11, fontWeight: '700', color: colors.iris800, flexShrink: 1 },
  label: { textTransform: 'uppercase', letterSpacing: 0.6 },
});
