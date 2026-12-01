import { useRouter } from 'expo-router';

import { strings } from '@/shared/i18n';
import { Button, Screen, Section } from '@/shared/ui';

import { AccountCard, LogoutButton } from '../components/account-card';

/** Owner "Settings" tab: entry to the admin portal. */
export function SettingsScreen() {
  const router = useRouter();
  const s = strings.profile;

  return (
    <Screen
      overline={`${strings.appName} · ${strings.roles.owner}`}
      title={s.settingsTitle}
      subtitle={s.adminHint}
    >
      <AccountCard />
      <Section title={s.admin}>
        <Button
          variant="secondary"
          label={s.adminTeam}
          onPress={() => router.push('/admin/team')}
        />
        <Button
          variant="secondary"
          label={s.adminServices}
          onPress={() => router.push('/admin/services')}
        />
        <Button
          variant="secondary"
          label={s.adminSalon}
          onPress={() => router.push('/admin/salon')}
        />
      </Section>
      <LogoutButton />
    </Screen>
  );
}
