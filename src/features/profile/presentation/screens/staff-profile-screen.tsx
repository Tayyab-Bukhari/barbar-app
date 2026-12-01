import { useSession, useStaff } from '@/shared/hooks';
import { strings } from '@/shared/i18n';
import { Screen } from '@/shared/ui';

import { AccountCard, LogoutButton } from '../components/account-card';
import { SalonInfo } from '../components/salon-info';

export function StaffProfileScreen() {
  const session = useSession();
  const staff = useStaff();
  const me = staff.data?.find((m) => m.id === session.data?.staffId);

  return (
    <Screen overline={`${strings.appName} · ${strings.roles.staff}`} title={strings.profile.title}>
      <AccountCard detail={me && `${strings.common.chair(me.chair)} · ${me.commissionPercent}%`} />
      <SalonInfo />
      <LogoutButton />
    </Screen>
  );
}
