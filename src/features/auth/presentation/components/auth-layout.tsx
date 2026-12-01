import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { strings } from '@/shared/i18n';
import { radius, spacing, useTheme } from '@/shared/theme';
import { AppText, Screen } from '@/shared/ui';

export function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const { gradients } = useTheme();
  return (
    <Screen overline={strings.appName} title={title} subtitle={subtitle}>
      <View style={styles.logoRow}>
        <LinearGradient colors={gradients.brand} style={styles.logo}>
          <AppText variant="display" accessibilityElementsHidden>
            ✂️
          </AppText>
        </LinearGradient>
      </View>
      {children}
    </Screen>
  );
}

const styles = StyleSheet.create({
  logoRow: { alignItems: 'center', paddingVertical: spacing.sm },
  logo: {
    width: 88,
    height: 88,
    borderRadius: radius.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
