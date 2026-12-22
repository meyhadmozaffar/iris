import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useToggleFollow } from '../hooks/useActions';
import { userOf, useStore } from '../store';
import { colors, radius } from '../theme';
import { Avatar } from './ui';

/** A member with their name, @handle, an optional note (e.g. "Follows you") and a Follow button. */
export function PersonRow({ userId, note }: { userId: string; note?: string }) {
  const { me, following } = useStore();
  const toggleFollow = useToggleFollow();
  const u = userOf(userId);
  const isFollowing = following.has(userId);
  return (
    <Pressable style={styles.row} onPress={() => router.push(`/user/${u.id}`)} accessibilityRole="button" accessibilityLabel={`${u.name}, @${u.handle}${note ? `, ${note}` : ''}`}>
      <Avatar user={u} size={44} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={styles.name} numberOfLines={1}>{u.name}</Text>
        <Text style={styles.meta} numberOfLines={1}>@{u.handle}</Text>
        {!!note && <Text style={styles.note} numberOfLines={1}>{note}</Text>}
      </View>
      {userId !== me && (
        <Pressable onPress={() => toggleFollow(userId)} style={[styles.follow, isFollowing && styles.followOn]} accessibilityRole="button" accessibilityLabel={`${isFollowing ? 'Unfollow' : 'Follow'} ${u.name}`}>
          <Text style={[styles.followText, isFollowing && { color: colors.iris700 }]}>{isFollowing ? 'Following' : 'Follow'}</Text>
        </Pressable>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.white, padding: 10, borderRadius: radius.md, marginBottom: 10, borderWidth: 1, borderColor: colors.line },
  name: { fontWeight: '700', color: colors.ink, fontSize: 15 },
  meta: { color: colors.muted, fontSize: 12, marginTop: 2 },
  note: { color: colors.iris700, fontSize: 12, fontWeight: '600', marginTop: 2 },
  follow: { backgroundColor: colors.iris700, paddingHorizontal: 14, paddingVertical: 7, borderRadius: radius.pill, minWidth: 92, alignItems: 'center' },
  followOn: { backgroundColor: colors.iris100 },
  followText: { color: colors.white, fontWeight: '700', fontSize: 13 },
});
