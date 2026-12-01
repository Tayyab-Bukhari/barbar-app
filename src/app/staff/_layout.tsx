import { strings } from '@/shared/i18n';
import { RoleTabs, type TabItem } from '@/shared/ui/role-tabs';

const TABS: TabItem[] = [
  { name: 'my-day', title: strings.tabs.today, icon: 'today' },
  { name: 'history', title: strings.tabs.history, icon: 'time' },
  { name: 'kamai', title: strings.tabs.earnings, icon: 'wallet' },
  { name: 'me', title: strings.tabs.profile, icon: 'person' },
];

export default function Layout() {
  return <RoleTabs tabs={TABS} />;
}
