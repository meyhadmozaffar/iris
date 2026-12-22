import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, radius } from '../theme';

/** Goes back a page, or to Home when there's nothing to go back to (e.g. a page opened from a shared link). */
export function goBackOrHome() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

/** The top-left Back button on every page outside the main tabs. */
export function BackButton() {
  return (
    <Pressable onPress={goBackOrHome} hitSlop={10} style={({ pressed }) => [styles.btn, pressed && { opacity: 0.6 }]} accessibilityRole="button" accessibilityLabel="Back">
      <Ionicons name="chevron-back" size={20} color={colors.iris700} />
      <Text style={styles.text}>Back</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingVertical: 6, paddingRight: 10, paddingLeft: 4, borderRadius: radius.pill, minHeight: 36 },
  text: { color: colors.iris700, fontSize: 16, fontWeight: '600' },
});
