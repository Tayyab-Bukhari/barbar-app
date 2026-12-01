import { avatarColors, colors, gradients } from './colors';
import { radius, shadows, sizes, spacing } from './layout';
import { fontFamily, typography } from './typography';

export const theme = {
  colors,
  avatarColors,
  gradients,
  spacing,
  radius,
  sizes,
  shadows,
  fontFamily,
  typography,
} as const;

export type Theme = typeof theme;
