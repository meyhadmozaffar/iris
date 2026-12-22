import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { InviteButton } from '../components/InviteButton';
import { PeopleSearch, matchesPerson } from '../components/PeopleSearch';
import { PersonRow } from '../components/PersonRow';
import { userOf, useStore } from '../store';
import { colors, fonts } from '../theme';

/** Everything for adding friends in one place: search, suggestions and an invite link. */
export default function FindFriends() {
  const { users, follows, following, me } = useStore();
  const [query, setQuery] = useState('');

  const { followBack, mutual, others } = useMemo(() => {
    const others = users.filter((u) => u.id !== me && !following.has(u.id));
    const followsMe = new Set(follows.filter((f) => f.followee === me).map((f) => f.follower));
    // People your friends follow, with the first friend who follows them.
    const viaFriend = new Map<string, string>();
    for (const f of follows) if (following.has(f.follower) && !viaFriend.has(f.followee)) viaFriend.set(f.followee, f.follower);
    const followBack = others.filter((u) => followsMe.has(u.id));
    const mutual = others.filter((u) => !followsMe.has(u.id) && viaFriend.has(u.id)).map((u) => ({ id: u.id, via: viaFriend.get(u.id)! }));
    const shown = new Set([...followBack.map((u) => u.id), ...mutual.map((m) => m.id)]);
    const rest = others.filter((u) => !shown.has(u.id)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return { followBack, mutual, others: rest };
  }, [users, follows, following, me]);

  const searching = !!query.trim();
  const results = searching ? users.filter((u) => u.id !== me && matchesPerson(u, query)) : [];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.iris50 }}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      automaticallyAdjustKeyboardInsets
    >
      <PeopleSearch value={query} onChange={setQuery} />
      {searching ? (
        <>
          {results.map((u) => <PersonRow key={u.id} userId={u.id} />)}
          {results.length === 0 && <Text style={styles.empty}>No one on Iris matches “{query.trim()}”. Invite them instead.</Text>}
          <InviteButton />
        </>
      ) : (
        <>
          <InviteButton />
          {followBack.length > 0 && <Text style={styles.section}>Follow back</Text>}
          {followBack.map((u) => <PersonRow key={u.id} userId={u.id} note="Follows you" />)}
          {mutual.length > 0 && <Text style={styles.section}>Friends of friends</Text>}
          {mutual.map(({ id, via }) => <PersonRow key={id} userId={id} note={`Followed by ${userOf(via).name.split(' ')[0]}`} />)}
          {others.length > 0 && <Text style={styles.section}>{followBack.length || mutual.length ? 'More people on Iris' : 'People on Iris'}</Text>}
          {others.map((u) => <PersonRow key={u.id} userId={u.id} />)}
          {!followBack.length && !mutual.length && !others.length && (
            <View style={{ paddingTop: 16 }}>
              <Text style={styles.empty}>You follow everyone on Iris so far. Invite more friends with the link above.</Text>
            </View>
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  section: { fontFamily: fonts.serif, fontSize: 20, fontWeight: '700', color: colors.ink, marginTop: 22, marginBottom: 10 },
  empty: { color: colors.muted, textAlign: 'center', padding: 16 },
});
