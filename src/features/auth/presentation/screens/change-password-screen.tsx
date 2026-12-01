import { useState } from 'react';

import { isStrongPassword } from '@/core';
import { useRepositories } from '@/shared/di/repositories-context';
import { useAction } from '@/shared/hooks';
import { strings } from '@/shared/i18n';
import { Button, ErrorText, TextField } from '@/shared/ui';

import { AuthLayout } from '../components/auth-layout';

export function ChangePasswordScreen() {
  const { auth } = useRepositories();
  const action = useAction();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const s = strings.auth;
  const strong = isStrongPassword(password);

  return (
    <AuthLayout title={s.newPasswordTitle} subtitle={s.newPasswordSubtitle}>
      <TextField
        label={s.newPassword}
        secureTextEntry
        autoComplete="new-password"
        value={password}
        onChangeText={setPassword}
        error={password && !strong ? s.weakPassword : null}
      />
      <TextField
        label={s.confirmPassword}
        secureTextEntry
        autoComplete="new-password"
        value={confirm}
        onChangeText={setConfirm}
        error={confirm && confirm !== password ? s.mismatch : null}
      />
      <ErrorText error={action.error} />
      <Button
        label={s.savePassword}
        loading={action.pending}
        disabled={!strong || confirm !== password}
        onPress={() => void action.run(() => auth.changePassword(password))}
      />
      <Button
        variant="secondary"
        label={strings.common.logout}
        onPress={() => void auth.signOut()}
      />
    </AuthLayout>
  );
}
