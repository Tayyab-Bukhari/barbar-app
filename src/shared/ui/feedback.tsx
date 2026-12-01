import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import type { AppError } from '@/core';
import { strings } from '@/shared/i18n';
import { spacing, useTheme } from '@/shared/theme';

import { AppText } from './app-text';
import { Button } from './button';

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <View style={styles.center}>
      <AppText variant="title" style={styles.text}>
        {title}
      </AppText>
      {hint && (
        <AppText color="textMuted" style={styles.text}>
          {hint}
        </AppText>
      )}
    </View>
  );
}

export function ErrorText({ error, message }: { error: AppError | null; message?: string }) {
  if (!error) return null;
  return (
    <AppText variant="bodyStrong" color="dangerText" accessibilityLiveRegion="polite">
      {message ?? strings.errors[error.code]}
    </AppText>
  );
}

interface QueryLike<T> {
  data: T | undefined;
  isError: boolean;
  refetch: () => unknown;
}

/**
 * Renders loading and error states, then the content once every query has data.
 * Cached data stays on screen if a refresh fails.
 */
export function QueryState<A, B = null, C = null>({
  query,
  second,
  third,
  children,
}: {
  query: QueryLike<A>;
  second?: QueryLike<B>;
  third?: QueryLike<C>;
  children: (a: A, b: B, c: C) => ReactNode;
}) {
  const { colors } = useTheme();
  const queries = [query, second, third].filter((q) => q !== undefined);

  if (queries.every((q) => q.data !== undefined)) {
    return <>{children(query.data as A, second?.data as B, third?.data as C)}</>;
  }
  if (queries.some((q) => q.isError)) {
    return (
      <View style={styles.center}>
        <AppText color="dangerText">{strings.errors.unknown}</AppText>
        <Button
          variant="secondary"
          label={strings.common.retry}
          onPress={() => queries.forEach((q) => void q.refetch())}
        />
      </View>
    );
  }
  return (
    <View style={styles.center} accessibilityLabel={strings.common.loading}>
      <ActivityIndicator color={colors.primary} size="large" />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', gap: spacing.md, padding: spacing.xl },
  text: { textAlign: 'center' },
});
