import { StyleSheet, TextInput, type TextInputProps, View } from 'react-native';

import { radius, sizes, spacing, useTheme } from '@/shared/theme';

import { AppText } from './app-text';

export interface TextFieldProps extends TextInputProps {
  label: string;
  error?: string | null;
}

export function TextField({ label, error, style, multiline, ...props }: TextFieldProps) {
  const { colors, typography } = useTheme();
  return (
    <View style={styles.field}>
      <AppText variant="overline" color="textMuted">
        {label}
      </AppText>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.textDisabled}
        multiline={multiline}
        {...props}
        style={[
          styles.input,
          typography.bodyStrong,
          multiline && styles.multiline,
          {
            color: colors.text,
            backgroundColor: colors.surface,
            borderColor: error ? colors.danger : colors.primaryMuted,
          },
          style,
        ]}
      />
      {error && (
        <AppText variant="caption" color="dangerText" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  input: {
    minHeight: sizes.inputHeight,
    borderRadius: radius.md,
    borderWidth: 1.5,
    paddingHorizontal: spacing.lg,
  },
  multiline: { minHeight: sizes.inputHeight * 2, paddingTop: spacing.md, textAlignVertical: 'top' },
});
