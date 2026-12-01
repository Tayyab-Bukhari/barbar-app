import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';

import { maskPhone, OTP_LENGTH, parsePakistaniMobile } from '@/core';
import { useRepositories } from '@/shared/di/repositories-context';
import { useAction } from '@/shared/hooks';
import { strings } from '@/shared/i18n';
import { Button, ErrorText, TextField } from '@/shared/ui';

import { AuthLayout } from '../components/auth-layout';

const RESEND_SECONDS = 30;

export function VerifyOtpScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ phone?: string; name?: string }>();
  const phone = parsePakistaniMobile(params.phone ?? '');
  const { auth } = useRepositories();
  const action = useAction();
  const [code, setCode] = useState('');
  const [wait, setWait] = useState(RESEND_SECONDS);
  const s = strings.auth;

  useEffect(() => {
    if (wait === 0) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  if (!phone) {
    return (
      <AuthLayout title={s.otpTitle}>
        <Button label={strings.common.back} onPress={() => router.replace('/login')} />
      </AuthLayout>
    );
  }

  // The root guard moves a signed-in user to their home screen.
  const verify = () => void action.run(() => auth.verifyOtp(phone, code));

  const resend = () => {
    setWait(RESEND_SECONDS);
    const name = params.name;
    void action.run(() => (name ? auth.signUpCustomer({ name, phone }) : auth.requestOtp(phone)));
  };

  const message =
    action.error?.code === 'not-found'
      ? s.otpNoAccount
      : action.error?.code === 'validation'
        ? s.otpWrong
        : undefined;

  return (
    <AuthLayout title={s.otpTitle} subtitle={s.otpSubtitle(maskPhone(phone))}>
      <TextField
        label={s.otp}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        maxLength={OTP_LENGTH}
        value={code}
        onChangeText={(text) => setCode(text.replace(/\D/g, ''))}
      />
      <ErrorText error={action.error} message={message} />
      <Button
        label={s.verify}
        onPress={verify}
        loading={action.pending}
        disabled={code.length !== OTP_LENGTH}
      />
      <Button
        variant="secondary"
        label={wait > 0 ? s.resendIn(wait) : s.resend}
        disabled={wait > 0}
        onPress={resend}
      />
      <Button variant="secondary" label={strings.common.back} onPress={() => router.back()} />
    </AuthLayout>
  );
}
