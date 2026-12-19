import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { ProfileForm } from '../components/ProfileForm';
import { colors, fonts } from '../theme';

/** Right after the first sign-in: pick a name and @handle so friends can find you. */
export default function Onboarding() {
  return (
    <View style={{ flex: 1, backgroundColor: colors.iris50 }}>
      <Text style={{ fontFamily: fonts.serif, fontSize: 28, fontWeight: '700', color: colors.ink, paddingHorizontal: 20, paddingTop: 12 }}>Create your profile</Text>
      <Text style={{ color: colors.muted, paddingHorizontal: 20, marginTop: 4, fontSize: 15 }}>This is how friends will find and follow you.</Text>
      <ProfileForm submitLabel="Start using Iris" onSaved={() => router.replace('/')} />
    </View>
  );
}
