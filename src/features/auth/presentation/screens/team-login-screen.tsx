import { useRouter } from 'expo-router';
import { useState } from 'react';

import { isEmail } from '@/core';
import { DEMO_PASSWORD, env } from '@/shared/config';
import { useRepositories } from '@/shared/di/repositories-context';
import { useAction } from '@/shared/hooks';
import { strings } from '@/shared/i18n';
import { Button, ErrorText, NoteCard, TextField } from '@/shared/ui';

import { AuthLayout } from '../components/auth-layout';

/** Owner, reception and staff. There is deliberately no sign-up and no role picker. */
export function TeamLoginScreen() {
  const router = useRouter();
  const { auth } = useRepositories();
  const action = useAction();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const s = strings.auth;

  const submit = () => void action.run(() => auth.signInTeam(email, password));

  const message =
    action.error?.code === 'unauthorized'
      ? s.badCredentials
      : action.error?.code === 'conflict'
        ? s.locked
        : undefined;

  return (
    <AuthLayout title={s.teamTitle} subtitle={s.teamSubtitle}>
      <TextField
        label={s.email}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
        value={email}
        onChangeText={setEmail}
      />
      <TextField
        label={s.password}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        value={password}
        onChangeText={setPassword}
        onSubmitEditing={submit}
      />
      <ErrorText error={action.error} message={message} />
      <Button
        label={s.login}
        onPress={submit}
        loading={action.pending}
        disabled={!isEmail(email) || password.length === 0}
      />
      <Button variant="secondary" label={s.customerLink} onPress={() => router.replace('/login')} />
      {env.EXPO_PUBLIC_DATA_SOURCE === 'mock' && (
        <NoteCard title={s.demo}>{s.demoTeam(DEMO_PASSWORD)}</NoteCard>
      )}
    </AuthLayout>
  );
}
