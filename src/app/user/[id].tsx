import { Link, router, useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';

import { ProfileView } from '../../components/ProfileView';
import { userById, useStore } from '../../store';
import { colors } from '../../theme';

function leaveProfile() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

export default function UserProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { status } = useStore();
  if (status === 'loading') return null;
  if (!userById[id]) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Text>User not found.</Text>
        <Link href="/" replace style={{ padding: 16, color: colors.iris700 }}>Go home</Link>
      </View>
    );
  }
  return <ProfileView userId={id} onBack={leaveProfile} />;
}
