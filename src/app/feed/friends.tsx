import { useMemo } from 'react';
import { FlatList, Pressable, Text } from 'react-native';

import { PostCard } from '../../components/PostCard';
import { useStore } from '../../store';
import { colors } from '../../theme';

export default function FriendsFeed() {
  const { posts, me, users, friendPage, moreFriends, loadMoreFriends } = useStore();
  const friendPosts = useMemo(() => posts.filter((p) => friendPage.has(p.id)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [posts, friendPage]);
  return (
    <FlatList
      style={{ flex: 1, backgroundColor: colors.iris50 }}
      contentContainerStyle={{ padding: 16 }}
      data={friendPosts}
      initialNumToRender={4}
      maxToRenderPerBatch={4}
      windowSize={7}
      ListFooterComponent={moreFriends ? (
        <Pressable accessibilityRole="button" onPress={loadMoreFriends} style={{ padding: 16, alignItems: 'center' }}>
          <Text style={{ color: colors.iris700, fontWeight: '700' }}>Load older visits</Text>
        </Pressable>
      ) : undefined}
      renderItem={({ item }) => <PostCard me={me} users={users} post={item} />}
    />
  );
}
