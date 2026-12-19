import { ProfileView } from '../../components/ProfileView';
import { useStore } from '../../store';

export default function MyProfile() {
  const { me } = useStore();
  return <ProfileView userId={me} />;
}
