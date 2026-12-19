import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleProp, StyleSheet, Text, ViewStyle } from 'react-native';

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
    <LinearGradient
      colors={[colors.goldLight, colors.gold]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.badge, style]}
      accessibilityLabel={`Closing soon, ${closingLabel(exhibition)}`}
    >
      <Ionicons name="hourglass" size={compact ? 10 : 12} color={colors.goldInk} />
      <Text style={[styles.text, compact && { fontSize: 10 }]}>{compact ? closingLabel(exhibition) : `Closing soon · ${closingLabel(exhibition)}`}</Text>
    </LinearGradient>
  );
}

/** Border style that frames a closing-soon tile in gold. */
export const goldFrame = { borderWidth: 2.5, borderColor: colors.gold } as const;

const styles = StyleSheet.create({
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 4, borderRadius: radius.pill },
  text: { color: colors.goldInk, fontWeight: '800', fontSize: 11, letterSpacing: 0.3 },
});
