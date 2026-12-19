import { useLocalSearchParams } from 'expo-router';
import { Text } from 'react-native';

import { ProfileView } from '../../components/ProfileView';
import { userById } from '../../store';

export default function UserProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  if (!userById[id]) return <Text style={{ padding: 40 }}>User not found.</Text>;
  return <ProfileView userId={id} />;
}
