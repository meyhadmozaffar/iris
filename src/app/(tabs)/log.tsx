import { useLocalSearchParams } from 'expo-router';

import { LogForm } from '../../components/LogForm';

export default function LogVisit() {
  // A finished plan's reminder also passes the day (visitedOn) and who went (with).
  const params = useLocalSearchParams<{ exhibitionId?: string; visitedOn?: string; with?: string }>();
  return <LogForm initialExhibitionId={params.exhibitionId} initialVisitedOn={params.visitedOn} initialWith={params.with} />;
}
