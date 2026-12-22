import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { PeopleSearch, matchesPerson } from '../../components/PeopleSearch';
import { PersonRow } from '../../components/PersonRow';
import { Segmented } from '../../components/ui';
import { userById, userOf, useStore } from '../../store';
import { colors } from '../../theme';

type Tab = 'followers' | 'following';

/** A member's followers and the people they follow, newest first, like Instagram's lists. */
export default function Connections() {
  const params = useLocalSearchParams<{ id: string; tab?: string }>();
  const { follows, following, me } = useStore();
  const [tab, setTab] = useState<Tab>(params.tab === 'following' ? 'following' : 'followers');
  const [query, setQuery] = useState('');
  const user = userOf(params.id);
  const isMe = params.id === me;

  const { followers, followed } = useMemo(() => {
    // Skip follows that point at a profile that no longer exists.
    const newest = [...follows].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return {
      followers: newest.filter((f) => f.followee === params.id && userById[f.follower]).map((f) => f.follower),
      followed: newest.filter((f) => f.follower === params.id && userById[f.followee]).map((f) => f.followee),
    };
  }, [follows, params.id]);
  const followsMe = useMemo(() => new Set(follows.filter((f) => f.followee === me).map((f) => f.follower)), [follows, me]);

  const ids = (tab === 'followers' ? followers : followed).filter((id) => matchesPerson(userById[id], query));
  const note = (id: string) => (id === me ? 'You' : followsMe.has(id) && !following.has(id) ? 'Follows you' : undefined);
  const empty = query.trim()
    ? `No one matches “${query.trim()}”.`
    : tab === 'followers'
      ? isMe ? 'No followers yet. Invite friends from Find friends.' : `No one follows ${user.name.split(' ')[0]} yet.`
      : isMe ? 'You’re not following anyone yet.' : `${user.name.split(' ')[0]} isn’t following anyone yet.`;

  return (
    <>
      <Stack.Screen options={{ title: user.name }} />
      <FlatList
        style={{ flex: 1, backgroundColor: colors.iris50 }}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
        data={ids}
        keyExtractor={(id) => id}
        ListHeaderComponent={
          <View>
            <View style={{ marginBottom: 14 }}>
              <Segmented<Tab>
                options={[
                  { key: 'followers', label: `${followers.length} ${followers.length === 1 ? 'follower' : 'followers'}` },
                  { key: 'following', label: `${followed.length} following` },
                ]}
                value={tab}
                onChange={setTab}
              />
            </View>
            <PeopleSearch value={query} onChange={setQuery} placeholder="Search" />
          </View>
        }
        renderItem={({ item }) => <PersonRow userId={item} note={note(item)} />}
        ListEmptyComponent={<Text style={styles.empty}>{empty}</Text>}
      />
    </>
  );
}

const styles = StyleSheet.create({
  empty: { color: colors.muted, textAlign: 'center', padding: 24 },
});
