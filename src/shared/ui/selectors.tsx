import { Pressable, StyleSheet, View } from 'react-native';

import { radius, sizes, spacing, useTheme } from '@/shared/theme';

import { AppText } from './app-text';

export interface Option<T extends string> {
  value: T;
  label: string;
  detail?: string;
  disabled?: boolean;
}

/** Wrapping chips. The caller owns the selection, so single and multi select both work. */
export function ChipGroup<T extends string>({
  options,
  selected,
  onToggle,
  columns,
}: {
  options: readonly Option<T>[];
  selected: readonly T[];
  onToggle: (value: T) => void;
  columns?: 2 | 3;
}) {
  const { colors } = useTheme();

  return (
    <View style={styles.group}>
      {options.map((option) => {
        const active = selected.includes(option.value);
        const textColor = option.disabled ? 'textOnDisabled' : active ? 'textOnPrimary' : 'text';
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected: active, disabled: !!option.disabled }}
            disabled={option.disabled}
            onPress={() => onToggle(option.value)}
            style={[
              styles.chip,
              columns === 2 && styles.half,
              columns === 3 && styles.third,
              { backgroundColor: colors.surface, borderColor: colors.border },
              active && { backgroundColor: colors.primary, borderColor: colors.primary },
              option.disabled && { backgroundColor: colors.disabled },
            ]}
          >
            <AppText
              variant="bodyStrong"
              color={textColor}
              style={option.disabled && styles.struck}
            >
              {option.label}
            </AppText>
            {option.detail && (
              <AppText variant="caption" color={active ? 'textOnPrimary' : 'textMuted'}>
                {option.detail}
              </AppText>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  const { colors } = useTheme();

  return (
    <View accessibilityRole="tablist" style={[styles.segments, { backgroundColor: colors.border }]}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(option.value)}
            style={[styles.segment, active && { backgroundColor: colors.primary }]}
          >
            <AppText variant="bodyStrong" color={active ? 'textOnPrimary' : 'text'}>
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Adds or removes a value, for multi-select chips. */
export const toggle = <T,>(list: readonly T[], value: T): T[] =>
  list.includes(value) ? list.filter((item) => item !== value) : [...list, value];

const styles = StyleSheet.create({
  group: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    minHeight: sizes.touchTarget,
    minWidth: sizes.touchTarget,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  half: { flexBasis: '47%', flexGrow: 1 },
  third: { flexBasis: '30%', flexGrow: 1 },
  struck: { textDecorationLine: 'line-through' },
  segments: { flexDirection: 'row', borderRadius: radius.md, padding: spacing.xs },
  segment: {
    flex: 1,
    minHeight: sizes.touchTarget,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
