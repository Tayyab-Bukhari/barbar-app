import { Redirect } from 'expo-router';

import { useSession } from '@/shared/hooks';
import { homeRoute } from '@/shared/lib/home-route';

export default function Index() {
  const session = useSession();
  return session.data === undefined ? null : <Redirect href={homeRoute(session.data)} />;
}
