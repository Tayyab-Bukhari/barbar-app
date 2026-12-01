/** "Navy & Copper" palette (docs/06-design-system.md). Screens use `colors`, never `palette`. */
const palette = {
  navy900: '#14263F',
  navy700: '#1E3A5F',
  navy500: '#2E5A87',
  navy300: '#8FAECB',
  navy200: '#C9D8E8',
  navy100: '#E8EFF7',
  copper500: '#B4622D',
  copper100: '#F8E6DA',
  ink900: '#101C2E',
  stone700: '#55524B',
  stone600: '#646058',
  stone400: '#9A958B',
  stone200: '#E6E2DA',
  sand100: '#ECE6DC',
  ivory50: '#F8F6F2',
  white: '#FFFFFF',
  green500: '#2E8B57',
  green700: '#1F6B40',
  green100: '#E2F2E8',
  orange500: '#D98E04',
  orange800: '#8A5A00',
  orange100: '#FDF0D5',
  red500: '#C93B3B',
  red700: '#A52A2A',
  red100: '#FBE9E7',
  gold500: '#F2C14E',
  gold200: '#EBD69A',
  gold100: '#FBF3DC',
  gold900: '#6A4E0A',
} as const;

export const colors = {
  primary: palette.navy700,
  primaryPressed: palette.navy900,
  primarySoft: palette.navy100,
  primaryMuted: palette.navy200,
  primaryLight: palette.navy300,
  accent: palette.copper500,
  accentSoft: palette.copper100,

  background: palette.ivory50,
  surface: palette.white,
  surfaceInverse: palette.ink900,
  border: palette.sand100,

  text: palette.ink900,
  textMuted: palette.stone600,
  /** Disabled and decorative text only: fails AA for body copy. */
  textDisabled: palette.stone400,
  textOnPrimary: palette.white,
  textOnInverse: palette.white,
  token: palette.gold500,
  disabled: palette.stone200,
  textOnDisabled: palette.stone700,

  success: palette.green500,
  successText: palette.green700,
  successSoft: palette.green100,
  warning: palette.orange500,
  warningText: palette.orange800,
  warningSoft: palette.orange100,
  danger: palette.red500,
  dangerText: palette.red700,
  dangerSoft: palette.red100,

  noteBackground: palette.gold100,
  noteBorder: palette.gold200,
  noteText: palette.gold900,
} as const;

/** Background colours for initial-letter avatars. */
export const avatarColors = ['#9DBBE0', '#E8AE87', '#9FCBBB', '#E9C77B', '#C6B5D8'] as const;

export const gradients = {
  /** Decoration only (logo): white text on the copper end is below AA. */
  brand: [palette.navy700, palette.copper500],
  /** Buttons and hero cards. White text passes AA across the whole gradient. */
  action: [palette.navy900, palette.navy500],
} as const;

export type ColorToken = keyof typeof colors;
