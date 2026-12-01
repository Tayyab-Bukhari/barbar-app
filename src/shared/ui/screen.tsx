import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { sizes, spacing, useTheme } from '@/shared/theme';

import { AppText } from './app-text';

/** Standard anatomy: overline, headline, subtitle, then content. Centred on wide screens. */
export function Screen({
  overline,
  title,
  subtitle,
  wide,
  children,
}: {
  overline?: string;
  title: string;
  subtitle?: string;
  wide?: boolean;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.fill, { backgroundColor: colors.background }]}
    >
      <KeyboardAvoidingView
        style={styles.fill}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
          <View
            style={[
              styles.content,
              { maxWidth: wide ? sizes.wideContentWidth : sizes.contentWidth },
            ]}
          >
            <View>
              {overline && (
                <AppText variant="overline" color="primary">
                  {overline}
                </AppText>
              )}
              <AppText variant="headline" accessibilityRole="header">
                {title}
              </AppText>
              {subtitle && <AppText color="textMuted">{subtitle}</AppText>}
            </View>
            {children}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <AppText variant="overline" color="textMuted">
        {title}
      </AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxxl, alignItems: 'center' },
  content: { width: '100%', gap: spacing.lg },
  section: { gap: spacing.sm },
});
