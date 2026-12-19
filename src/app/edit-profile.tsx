import { router } from 'expo-router';

import { ProfileForm } from '../components/ProfileForm';
import { useToast } from '../components/Toast';
import { useMe } from '../store';

export default function EditProfile() {
  const meUser = useMe();
  const toast = useToast();
  // The form takes its starting values once, so wait until the profile has loaded.
  if (!meUser) return null;
  return (
    <ProfileForm
      existing={meUser}
      submitLabel="Save"
      onSaved={() => {
        toast({ message: 'Profile saved', icon: 'checkmark-circle' });
        if (router.canGoBack()) router.back();
        else router.replace('/profile');
      }}
    />
  );
}
