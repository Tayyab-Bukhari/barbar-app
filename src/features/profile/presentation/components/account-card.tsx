import { useRepositories } from '@/shared/di/repositories-context';
import { useSession } from '@/shared/hooks';
import { strings } from '@/shared/i18n';
import { Avatar, Button, Card, ListRow } from '@/shared/ui';

export function AccountCard({ detail }: { detail?: string }) {
  const session = useSession();
  if (!session.data) return null;
  return (
    <Card>
      <ListRow
        leading={<Avatar name={session.data.name} />}
        title={session.data.name}
        subtitle={[strings.roles[session.data.role], detail].filter(Boolean).join(' · ')}
      />
    </Card>
  );
}

export function LogoutButton() {
  const { auth } = useRepositories();
  return (
    <Button variant="danger" label={strings.common.logout} onPress={() => void auth.signOut()} />
  );
}
