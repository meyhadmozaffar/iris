import { Ionicons } from '@expo/vector-icons';
import { Platform, Pressable, Share, StyleSheet, Text } from 'react-native';

import { PUBLIC_WEB_URL } from '../config';
import { haptics } from '../feedback';
import { useMe } from '../store';
import { colors, radius } from '../theme';
import { useToast } from './Toast';

/** Shares a link to Iris (and your profile), so friends can join and follow you. */
export function InviteButton({ compact }: { compact?: boolean }) {
  const meUser = useMe();
  const toast = useToast();
  const link = meUser ? `${PUBLIC_WEB_URL}/user/${meUser.id}` : PUBLIC_WEB_URL;
  const message = `I'm logging the art I see on Iris. Join me and follow @${meUser?.handle ?? ''}: ${link}`;

  const invite = async () => {
    haptics.tap();
    try {
      if (Platform.OS !== 'web') {
        await Share.share({ message });
        return;
      }
      const nav = typeof navigator !== 'undefined' ? navigator : undefined;
      if (nav?.share) {
        await nav.share({ title: 'Iris', text: message });
        return;
      }
      await nav?.clipboard?.writeText(message);
      toast({ message: 'Invite link copied. Paste it to a friend.', icon: 'link' });
    } catch {
      // Closing the share sheet throws on some browsers; nothing to report.
    }
  };

  return (
    <Pressable onPress={invite} style={[styles.btn, compact && styles.compact]} accessibilityRole="button" accessibilityLabel="Invite friends to Iris">
      <Ionicons name="person-add-outline" size={16} color={colors.iris950} />
      <Text style={styles.text}>Invite friends</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.beard, borderRadius: radius.pill, paddingVertical: 12, paddingHorizontal: 18, minHeight: 44 },
  compact: { paddingVertical: 8, minHeight: 40 },
  text: { fontWeight: '800', color: colors.iris950 },
});
