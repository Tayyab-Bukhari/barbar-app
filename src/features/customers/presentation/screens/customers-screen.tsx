import { CustomerBrowser } from '@/features/customer-history';
import { useCustomers } from '@/shared/hooks';
import { strings } from '@/shared/i18n';
import { Screen } from '@/shared/ui';

export function CustomersScreen() {
  const customers = useCustomers();
  return (
    <Screen
      overline={`${strings.appName} · ${strings.roles.owner}`}
      title={strings.customers.title}
      subtitle={customers.data && strings.customers.subtitle(customers.data.length)}
    >
      <CustomerBrowser />
    </Screen>
  );
}
