import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/inter';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { AppProviders } from '@/di/app-providers';
import { useSession } from '@/shared/hooks';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
  });

  if (!loaded && !error) return null;

  return (
    <AppProviders>
      <StatusBar style="dark" />
      <RoleNavigator />
    </AppProviders>
  );
}

/**
 * Each area is reachable only by its role. Expo Router redirects when a guard closes, for example
 * after login or logout. This is navigation only: the backend enforces access to data.
 */
function RoleNavigator() {
  const { data: session, isError } = useSession();
  const ready = session !== undefined || isError;

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  const role = session && !session.mustChangePassword ? session.role : null;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Protected guard={!session}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={!!session?.mustChangePassword}>
        <Stack.Screen name="change-password" />
      </Stack.Protected>
      <Stack.Protected guard={role === 'customer'}>
        <Stack.Screen name="customer" />
      </Stack.Protected>
      <Stack.Protected guard={role === 'reception'}>
        <Stack.Screen name="reception" />
      </Stack.Protected>
      <Stack.Protected guard={role === 'staff'}>
        <Stack.Screen name="staff" />
      </Stack.Protected>
      <Stack.Protected guard={role === 'owner'}>
        <Stack.Screen name="owner" />
        <Stack.Screen name="admin" />
      </Stack.Protected>
    </Stack>
  );
}
