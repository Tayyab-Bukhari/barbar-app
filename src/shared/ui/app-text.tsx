import { Text, type TextProps } from 'react-native';

import { type ColorToken, type TypographyVariant, useTheme } from '@/shared/theme';

export interface AppTextProps extends TextProps {
  variant?: TypographyVariant;
  color?: ColorToken;
}

export function AppText({ variant = 'body', color = 'text', style, ...props }: AppTextProps) {
  const { colors, typography } = useTheme();

  return <Text {...props} style={[typography[variant], { color: colors[color] }, style]} />;
}
