import { strings } from '@/shared/i18n';
import { Screen } from '@/shared/ui';

import { CustomerBrowser } from '../components/customer-browser';

export function StaffHistoryScreen() {
  return (
    <Screen
      overline={`${strings.appName} · ${strings.roles.staff}`}
      title={strings.history.title}
      subtitle={strings.history.subtitle}
    >
      <CustomerBrowser />
    </Screen>
  );
}
