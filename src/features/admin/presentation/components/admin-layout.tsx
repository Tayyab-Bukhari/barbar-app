import { type Href, usePathname, useRouter } from 'expo-router';
import type { ReactNode } from 'react';

import { strings } from '@/shared/i18n';
import { Button, Screen, SegmentedControl } from '@/shared/ui';

const SECTIONS = [
  { value: '/admin/team', label: strings.admin.team },
  { value: '/admin/services', label: strings.admin.services },
  { value: '/admin/salon', label: strings.admin.salon },
];

/** Shared frame of the admin portal. Wide on browsers, single column on phones. */
export function AdminLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();

  return (
    <Screen
      wide
      overline={`${strings.appName} · ${strings.profile.admin}`}
      title={title}
      subtitle={subtitle}
    >
      <SegmentedControl
        options={SECTIONS}
        value={pathname}
        onChange={(path) => router.replace(path as Href)}
      />
      {children}
      <Button
        variant="secondary"
        label={strings.admin.exit}
        onPress={() => router.replace('/owner/earnings')}
      />
    </Screen>
  );
}
