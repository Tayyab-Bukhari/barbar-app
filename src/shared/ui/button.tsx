import { LinearGradient } from 'expo-linear-gradient';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { radius, sizes, spacing, useTheme } from '@/shared/theme';

import { AppText } from './app-text';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  loading?: boolean;
}

/**
 * Readability rules: 17pt bold, 56 high, AA contrast in every state. A disabled button changes
 * colour instead of fading, so its label stays legible.
 */
export function Button({ label, onPress, variant = 'primary', disabled, loading }: ButtonProps) {
  const { colors, gradients, shadows } = useTheme();
  const inactive = disabled || loading;
  const filled = variant === 'primary' && !disabled;
  const textColor = disabled
    ? 'textOnDisabled'
    : variant === 'primary'
      ? 'textOnPrimary'
      : variant === 'danger'
        ? 'dangerText'
        : 'primaryPressed';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        filled && shadows.raised,
        disabled && { backgroundColor: colors.disabled },
        !disabled &&
          variant !== 'primary' && {
            backgroundColor: colors.surface,
            borderWidth: 1.5,
            borderColor: variant === 'danger' ? colors.danger : colors.primary,
          },
        pressed && styles.pressed,
      ]}
    >
      {filled && (
        <LinearGradient
          colors={gradients.action}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[StyleSheet.absoluteFill, styles.gradient]}
        />
      )}
      <View style={styles.content}>
        {loading && <ActivityIndicator color={colors[textColor]} />}
        <AppText variant="button" color={textColor} style={styles.label}>
          {label}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: sizes.buttonHeight,
    borderRadius: radius.md,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  gradient: { borderRadius: radius.md },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  label: { textAlign: 'center', flexShrink: 1 },
  pressed: { opacity: 0.88, transform: [{ scale: 0.99 }] },
});
