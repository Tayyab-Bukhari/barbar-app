import { strings } from '@/shared/i18n';
import { RoleTabs, type TabItem } from '@/shared/ui/role-tabs';

const TABS: TabItem[] = [
  { name: 'home', title: strings.tabs.home, icon: 'home' },
  { name: 'booking', title: strings.tabs.booking, icon: 'calendar' },
  { name: 'queue', title: strings.tabs.queue, icon: 'people' },
  { name: 'profile', title: strings.tabs.profile, icon: 'person' },
];

export default function Layout() {
  return <RoleTabs tabs={TABS} />;
}
