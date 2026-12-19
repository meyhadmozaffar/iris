import { useLocalSearchParams } from 'expo-router';

import { LogForm } from '../../components/LogForm';

export default function LogVisit() {
  const params = useLocalSearchParams<{ exhibitionId?: string }>();
  return <LogForm initialExhibitionId={params.exhibitionId} />;
}
