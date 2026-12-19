import { ScrollView } from 'react-native';

import { PostCard } from '../../components/PostCard';
import { useStore } from '../../store';
import { colors } from '../../theme';

export default function FriendsFeed() {
  const { posts, following } = useStore();
  const friendPosts = posts.filter((p) => following.has(p.userId)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.iris50 }} contentContainerStyle={{ padding: 16 }}>
      {friendPosts.map((p) => (
        <PostCard key={p.id} post={p} />
      ))}
    </ScrollView>
  );
}
