import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { radius, spacing, useTheme } from '@/shared/theme';

import { AppText } from './app-text';

export function Card({
  children,
  highlighted,
  style,
}: {
  children: ReactNode;
  highlighted?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors, shadows } = useTheme();
  return (
    <View
      style={[
        styles.card,
        shadows.card,
        { backgroundColor: colors.surface, borderColor: colors.border },
        highlighted && { borderColor: colors.primary, borderWidth: 2 },
        style,
      ]}
    >
      {children}
    </View>
  );
}

/** Gradient card for the one number that matters on a screen. */
export function HeroCard({
  label,
  value,
  caption,
  aside,
}: {
  label: string;
  value: string;
  caption?: string;
  aside?: string;
}) {
  const { gradients } = useTheme();
  return (
    <LinearGradient
      colors={gradients.action}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.hero}
    >
      <View style={styles.heroTop}>
        <AppText variant="overline" color="textOnPrimary">
          {label}
        </AppText>
        {aside && (
          <AppText variant="bodyStrong" color="textOnPrimary">
            {aside}
          </AppText>
        )}
      </View>
      <AppText variant="display" color="textOnPrimary">
        {value}
      </AppText>
      {caption && (
        <AppText variant="bodyStrong" color="textOnPrimary">
          {caption}
        </AppText>
      )}
    </LinearGradient>
  );
}

/** Dark card for token numbers and totals. */
export function InverseCard({
  value,
  title,
  caption,
}: {
  value: string;
  title: string;
  caption?: string;
}) {
  const { colors } = useTheme();
  return (
    <View style={[styles.inverse, { backgroundColor: colors.surfaceInverse }]}>
      <AppText variant="headline" color="token">
        {value}
      </AppText>
      <View style={styles.grow}>
        <AppText variant="bodyStrong" color="textOnInverse">
          {title}
        </AppText>
        {caption && (
          <AppText variant="caption" color="textOnInverse">
            {caption}
          </AppText>
        )}
      </View>
    </View>
  );
}

export function NoteCard({ title, children }: { title?: string; children: string }) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.note,
        { backgroundColor: colors.noteBackground, borderColor: colors.noteBorder },
      ]}
    >
      {title && (
        <AppText variant="overline" color="noteText">
          {title}
        </AppText>
      )}
      <AppText variant="bodyStrong" color="noteText">
        {children}
      </AppText>
    </View>
  );
}

export function StatTile({ value, label }: { value: string; label: string }) {
  return (
    <Card style={styles.grow}>
      <AppText variant="headline" color="primary">
        {value}
      </AppText>
      <AppText variant="caption" color="textMuted">
        {label}
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, borderWidth: 1, padding: spacing.lg, gap: spacing.sm },
  hero: { borderRadius: radius.xl, padding: spacing.xl, gap: spacing.xs },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
  inverse: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  note: { borderRadius: radius.lg, borderWidth: 1, padding: spacing.md, gap: spacing.xs },
  grow: { flex: 1 },
});
