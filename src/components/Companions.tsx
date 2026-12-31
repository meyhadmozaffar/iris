import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Post } from '../data/types';
import { companionsOf } from '../store';
import { colors, radius } from '../theme';
import { Avatar } from './ui';

/** Bubbles for the people tagged in a visit. Tapping one opens their profile. */
export function Companions({ post, me }: { post: Post; me: string }) {
  const people = companionsOf(post);
  if (!people.length) return null;
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{post.userId === me ? 'Joined you' : 'Also there'}</Text>
      {people.map((user) => {
        const name = user.id === me ? 'You' : user.name.split(' ')[0];
        return (
          <Pressable key={user.id} style={styles.bubble} hitSlop={4} onPress={() => router.push(`/user/${user.id}`)} accessibilityRole="link" accessibilityLabel={user.id === me ? 'Your profile' : `${user.name}’s profile`}>
            <Avatar user={user} size={26} />
            <Text style={styles.name}>{name}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 12 },
  label: { color: colors.muted, fontSize: 13 },
  bubble: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 3, paddingRight: 12, paddingVertical: 3, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white },
  name: { color: colors.ink, fontWeight: '700', fontSize: 13 },
});
