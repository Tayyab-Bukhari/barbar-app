import { strings } from '@/shared/i18n';
import { RoleTabs, type TabItem } from '@/shared/ui/role-tabs';

const TABS: TabItem[] = [
  { name: 'today', title: strings.tabs.today, icon: 'today' },
  { name: 'walk-in', title: strings.tabs.walkIn, icon: 'person-add' },
  { name: 'billing', title: strings.tabs.billing, icon: 'receipt' },
  { name: 'more', title: strings.tabs.more, icon: 'menu' },
];

export default function Layout() {
  return <RoleTabs tabs={TABS} />;
}
