import { ProfileView } from '../../components/ProfileView';
import { ME } from '../../data/seed';

export default function MyGallery() {
  return <ProfileView userId={ME} />;
}
