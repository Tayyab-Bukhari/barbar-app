import { useSalon } from '@/shared/hooks';
import { strings } from '@/shared/i18n';
import { Card, ListRow, Screen, Section } from '@/shared/ui';

import { AccountCard, LogoutButton } from '../components/account-card';
import { SalonInfo } from '../components/salon-info';

/** Reception "More" tab: account, merchant tills for quick reference, rate list. */
export function MoreScreen() {
  const salon = useSalon();
  const s = strings.profile;

  return (
    <Screen overline={`${strings.appName} · ${strings.roles.reception}`} title={s.moreTitle}>
      <AccountCard />
      {salon.data && (
        <Section title={s.accounts}>
          <Card>
            <ListRow title={strings.payment.jazzcash} trailing={salon.data.jazzCashTill} />
            <ListRow title={strings.payment.easypaisa} trailing={salon.data.easypaisaTill} />
          </Card>
        </Section>
      )}
      <SalonInfo />
      <LogoutButton />
    </Screen>
  );
}
