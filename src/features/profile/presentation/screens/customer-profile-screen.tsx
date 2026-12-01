import { dayKey, formatDay, formatPKR, maskPhone } from '@/core';
import { useCustomer, useCustomerBills, useSession } from '@/shared/hooks';
import { strings } from '@/shared/i18n';
import { AppText, Card, ListRow, QueryState, Screen, Section } from '@/shared/ui';

import { AccountCard, LogoutButton } from '../components/account-card';
import { SalonInfo } from '../components/salon-info';

export function CustomerProfileScreen() {
  const session = useSession();
  const customerId = session.data?.customerId ?? null;
  const customer = useCustomer(customerId);
  const visits = useCustomerBills(customerId);
  const s = strings.profile;

  return (
    <Screen overline={`${strings.appName} · ${strings.roles.customer}`} title={s.title}>
      <AccountCard detail={customer.data ? maskPhone(customer.data.phone) : undefined} />
      <Section title={s.visits}>
        <QueryState query={visits}>
          {(list) => (
            <Card>
              {list.length === 0 && <AppText color="textMuted">{s.noVisits}</AppText>}
              {list.map((visit) => (
                <ListRow
                  key={visit.id}
                  title={visit.lines.map((l) => l.name).join(' + ')}
                  subtitle={`${formatDay(dayKey(visit.paidAt))} · ${strings.payment[visit.method]}`}
                  trailing={formatPKR(visit.total)}
                />
              ))}
            </Card>
          )}
        </QueryState>
      </Section>
      <SalonInfo />
      <LogoutButton />
    </Screen>
  );
}
