/** 4-point grid. */
export const spacing = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;

export const radius = { sm: 8, md: 12, lg: 16, xl: 24, pill: 999 } as const;

export const sizes = {
  /** Minimum tap target on both platforms. */
  touchTarget: 48,
  buttonHeight: 56,
  inputHeight: 52,
  avatar: 40,
  icon: 24,
  /** Content is centred and never wider than this. */
  webTabBar: 68,
  contentWidth: 560,
  wideContentWidth: 960,
} as const;

export const shadows = {
  card: { boxShadow: '0px 2px 8px rgba(28, 21, 48, 0.06)' },
  raised: { boxShadow: '0px 8px 20px rgba(112, 72, 232, 0.25)' },
} as const;
