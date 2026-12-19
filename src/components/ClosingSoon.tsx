import { Ionicons } from '@expo/vector-icons';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';

import { Exhibition } from '../data/types';
import { daysLeft, isClosingSoon } from '../store';
import { colors, radius } from '../theme';

export function closingLabel(e: Exhibition) {
  const d = daysLeft(e) ?? 0;
  if (d <= 0) return 'Last day';
  return d === 1 ? '1 day left' : `${d} days left`;
}

/** Gold pill shown on any tile whose exhibition closes within CLOSING_SOON_DAYS. */
export function ClosingSoonBadge({ exhibition, compact, style }: { exhibition: Exhibition; compact?: boolean; style?: StyleProp<ViewStyle> }) {
  if (!isClosingSoon(exhibition)) return null;
  return (
    <View
      style={[styles.badge, style]}
      accessibilityLabel={`Closing soon, ${closingLabel(exhibition)}`}
    >
      <Ionicons name="hourglass" size={compact ? 10 : 12} color={colors.goldInk} />
      <Text style={[styles.text, compact && { fontSize: 10 }]}>{closingLabel(exhibition)}</Text>
    </View>
  );
}

/** Border style that frames a closing-soon tile in gold. */
export const goldFrame = { borderWidth: 2.5, borderColor: colors.gold } as const;

const styles = StyleSheet.create({
  badge: { backgroundColor: colors.goldLight, flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 4, borderRadius: radius.pill },
  text: { color: colors.goldInk, fontWeight: '800', fontSize: 11, letterSpacing: 0.3 },
});
