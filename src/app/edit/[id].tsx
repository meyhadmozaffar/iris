import { useLocalSearchParams } from 'expo-router';
import { Text } from 'react-native';

import { LogForm } from '../../components/LogForm';
import { ME } from '../../data/seed';
import { useStore } from '../../store';

export default function EditVisit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const post = useStore().posts.find((p) => p.id === id);
  if (!post || post.userId !== ME) return <Text style={{ padding: 40 }}>You can only edit your own posts.</Text>;
  return <LogForm editing={post} />;
}
