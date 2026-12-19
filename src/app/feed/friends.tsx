import { useMemo } from 'react';
import { FlatList } from 'react-native';

import { PostCard } from '../../components/PostCard';
import { useStore } from '../../store';
import { colors } from '../../theme';

export default function FriendsFeed() {
  const { posts, users, following } = useStore();
  const friendPosts = useMemo(() => posts.filter((p) => following.has(p.userId)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [posts, following]);
  return (
    <FlatList
      style={{ flex: 1, backgroundColor: colors.iris50 }}
      contentContainerStyle={{ padding: 16 }}
      data={friendPosts}
      initialNumToRender={4}
      maxToRenderPerBatch={4}
      windowSize={7}
      renderItem={({ item }) => <PostCard users={users} post={item} />}
    />
  );
}
