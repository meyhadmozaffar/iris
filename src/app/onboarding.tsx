import { Text, View } from 'react-native';

import { ProfileForm } from '../components/ProfileForm';
import { colors, fonts } from '../theme';

/** The first time someone opens Iris: pick a name and @handle so friends can find you. */
export default function Onboarding() {
  return (
    <View style={{ flex: 1, backgroundColor: colors.iris50 }}>
      <Text style={{ fontFamily: fonts.serif, fontSize: 28, fontWeight: '700', color: colors.ink, paddingHorizontal: 20, paddingTop: 12 }}>Create your profile</Text>
      <Text style={{ color: colors.muted, paddingHorizontal: 20, marginTop: 4, fontSize: 15 }}>This is how friends will find and follow you.</Text>
      <Text style={{ color: colors.muted, paddingHorizontal: 20, marginTop: 8, fontSize: 13, lineHeight: 18 }}>
        No password needed: Iris remembers you on this device. If you clear your browser data or switch phones, you’ll start a new profile.
      </Text>
      {/* The root layout sends you on (to an invite link, say) once the profile exists. */}
      <ProfileForm submitLabel="Start using Iris" onSaved={() => {}} />
    </View>
  );
}
