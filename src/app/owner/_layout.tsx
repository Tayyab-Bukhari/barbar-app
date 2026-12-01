import { strings } from '@/shared/i18n';
import { RoleTabs, type TabItem } from '@/shared/ui/role-tabs';

const TABS: TabItem[] = [
  { name: 'earnings', title: strings.tabs.earnings, icon: 'cash' },
  { name: 'commission', title: strings.tabs.staff, icon: 'people' },
  { name: 'customers', title: strings.tabs.customers, icon: 'person-circle' },
  { name: 'settings', title: strings.tabs.settings, icon: 'settings' },
];

export default function Layout() {
  return <RoleTabs tabs={TABS} />;
}
