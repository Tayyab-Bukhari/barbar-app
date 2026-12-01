import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { radius, sizes, spacing, useTheme } from '@/shared/theme';

import { AppText } from './app-text';

const initials = (name: string) =>
  name
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0] ?? '')
    .join('')
    .toUpperCase();

export function Avatar({ name }: { name: string }) {
  const { avatarColors, colors } = useTheme();
  const index = [...name].reduce((sum, letter) => sum + letter.charCodeAt(0), 0);
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.avatar, { backgroundColor: avatarColors[index % avatarColors.length] }]}
    >
      {/* Dark initials keep contrast on the light avatar colours. */}
      <AppText variant="bodyStrong" style={{ color: colors.surfaceInverse }}>
        {initials(name)}
      </AppText>
    </View>
  );
}

export type Tone = 'neutral' | 'primary' | 'success' | 'warning' | 'accent';

export function StatusPill({ label, tone = 'neutral' }: { label: string; tone?: Tone }) {
  const { colors } = useTheme();
  const tones = {
    neutral: [colors.border, colors.textMuted],
    primary: [colors.primarySoft, colors.primaryPressed],
    success: [colors.successSoft, colors.successText],
    warning: [colors.warningSoft, colors.warningText],
    accent: [colors.accentSoft, colors.text],
  } as const;
  const [background, color] = tones[tone];
  return (
    <View style={[styles.pill, { backgroundColor: background }]}>
      <AppText variant="caption" style={{ color }}>
        {label}
      </AppText>
    </View>
  );
}

export function ListRow({
  title,
  subtitle,
  leading,
  trailing,
  onPress,
}: {
  title: string;
  subtitle?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  onPress?: () => void;
}) {
  const content = (
    <>
      {leading}
      <View style={styles.grow}>
        <AppText variant="bodyStrong">{title}</AppText>
        {subtitle && (
          <AppText variant="caption" color="textMuted">
            {subtitle}
          </AppText>
        )}
      </View>
      {typeof trailing === 'string' ? <AppText variant="bodyStrong">{trailing}</AppText> : trailing}
    </>
  );
  return onPress ? (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.row}>
      {content}
    </Pressable>
  ) : (
    <View style={styles.row}>{content}</View>
  );
}

/** `value` is 0–1. */
export function ProgressBar({ value, label }: { value: number; label: string }) {
  const { colors } = useTheme();
  const percent = Math.round(Math.min(Math.max(value, 0), 1) * 100);
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: percent }}
      style={[styles.track, { backgroundColor: colors.border }]}
    >
      <View style={[styles.fill, { width: `${percent}%`, backgroundColor: colors.primary }]} />
    </View>
  );
}

const CHART_HEIGHT = 96;

/** Columns with the highest value in the accent colour. Each column is read out with its value. */
export function BarChart({
  bars,
}: {
  bars: readonly { key: string; label: string; value: number; description: string }[];
}) {
  const { colors } = useTheme();
  const max = Math.max(1, ...bars.map((bar) => bar.value));
  return (
    <View style={styles.chart}>
      {bars.map((bar) => (
        <View key={bar.key} accessible accessibilityLabel={bar.description} style={styles.column}>
          <View
            style={[
              styles.columnBar,
              {
                height: Math.max(spacing.xs, (bar.value / max) * CHART_HEIGHT),
                backgroundColor: bar.value === max ? colors.accent : colors.primaryMuted,
              },
            ]}
          />
          <AppText variant="caption" color="textMuted">
            {bar.label}
          </AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    width: sizes.avatar,
    height: sizes.avatar,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: { borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: sizes.touchTarget,
  },
  grow: { flex: 1 },
  track: { height: 6, borderRadius: radius.pill, overflow: 'hidden' },
  fill: { height: '100%' },
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  column: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: spacing.xs },
  columnBar: { alignSelf: 'stretch', borderRadius: radius.sm },
});
