import { useRouter } from 'expo-router';
import { useState } from 'react';

import { parsePakistaniMobile } from '@/core';
import { DEMO_OTP, env } from '@/shared/config';
import { useRepositories } from '@/shared/di/repositories-context';
import { useAction } from '@/shared/hooks';
import { strings } from '@/shared/i18n';
import { Button, ErrorText, NoteCard, TextField } from '@/shared/ui';

import { AuthLayout } from '../components/auth-layout';

export function CustomerLoginScreen() {
  const router = useRouter();
  const { auth } = useRepositories();
  const action = useAction();
  const [input, setInput] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const phone = parsePakistaniMobile(input);
  const s = strings.auth;

  const submit = () => {
    setSubmitted(true);
    if (!phone) return;
    void action.run(
      () => auth.requestOtp(phone),
      () => router.push({ pathname: '/verify-otp', params: { phone } }),
    );
  };

  return (
    <AuthLayout title={s.loginTitle} subtitle={s.footnote}>
      <TextField
        label={s.mobile}
        placeholder={s.mobilePlaceholder}
        keyboardType="phone-pad"
        autoComplete="tel"
        value={input}
        onChangeText={setInput}
        onSubmitEditing={submit}
        error={submitted && !phone ? s.invalidMobile : null}
      />
      <ErrorText error={action.error} />
      <Button label={s.sendCode} onPress={submit} loading={action.pending} />
      <Button variant="secondary" label={s.noAccount} onPress={() => router.push('/signup')} />
      <Button variant="secondary" label={s.teamLink} onPress={() => router.push('/team-login')} />
      {env.EXPO_PUBLIC_DATA_SOURCE === 'mock' && (
        <NoteCard title={s.demo}>{s.demoCustomer(DEMO_OTP)}</NoteCard>
      )}
    </AuthLayout>
  );
}
