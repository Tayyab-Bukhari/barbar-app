import type { TextStyle } from 'react-native';

export const fontFamily = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semiBold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  extraBold: 'Inter_800ExtraBold',
} as const;

export const typography = {
  display: { fontFamily: fontFamily.extraBold, fontSize: 40, lineHeight: 48 },
  headline: { fontFamily: fontFamily.extraBold, fontSize: 24, lineHeight: 30 },
  title: { fontFamily: fontFamily.bold, fontSize: 18, lineHeight: 24 },
  bodyStrong: { fontFamily: fontFamily.semiBold, fontSize: 15, lineHeight: 22 },
  body: { fontFamily: fontFamily.medium, fontSize: 15, lineHeight: 22 },
  button: { fontFamily: fontFamily.bold, fontSize: 17, lineHeight: 24, letterSpacing: 0.2 },
  caption: { fontFamily: fontFamily.medium, fontSize: 12, lineHeight: 16 },
  overline: {
    fontFamily: fontFamily.bold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
} as const satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof typography;
