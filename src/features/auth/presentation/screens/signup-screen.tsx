import { useRouter } from 'expo-router';
import { useState } from 'react';

import { isPersonName, parsePakistaniMobile } from '@/core';
import { useRepositories } from '@/shared/di/repositories-context';
import { useAction } from '@/shared/hooks';
import { strings } from '@/shared/i18n';
import { Button, ErrorText, TextField } from '@/shared/ui';

import { AuthLayout } from '../components/auth-layout';

/** Public sign-up. It can only create customer accounts. */
export function SignupScreen() {
  const router = useRouter();
  const { auth } = useRepositories();
  const action = useAction();
  const [name, setName] = useState('');
  const [input, setInput] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const phone = parsePakistaniMobile(input);
  const s = strings.auth;

  const submit = () => {
    setSubmitted(true);
    if (!phone || !isPersonName(name)) return;
    void action.run(
      () => auth.signUpCustomer({ name, phone }),
      () => router.push({ pathname: '/verify-otp', params: { phone, name } }),
    );
  };

  return (
    <AuthLayout title={s.signupTitle}>
      <TextField
        label={s.name}
        autoComplete="name"
        value={name}
        onChangeText={setName}
        error={submitted && !isPersonName(name) ? s.invalidName : null}
      />
      <TextField
        label={s.mobile}
        placeholder={s.mobilePlaceholder}
        keyboardType="phone-pad"
        autoComplete="tel"
        value={input}
        onChangeText={setInput}
        error={submitted && !phone ? s.invalidMobile : null}
      />
      <ErrorText error={action.error} />
      <Button label={s.signup} onPress={submit} loading={action.pending} />
      <Button variant="secondary" label={s.haveAccount} onPress={() => router.replace('/login')} />
    </AuthLayout>
  );
}
