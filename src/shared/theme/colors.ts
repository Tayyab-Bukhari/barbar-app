/** Raw colours sampled from the blueprint PDF. Screens use `colors`, never `palette`. */
const palette = {
  purple700: '#5B3CC4',
  purple500: '#7048E8',
  purple300: '#B197FC',
  purple200: '#D9CFF7',
  purple100: '#F0EBFF',
  pink500: '#E64980',
  pink700: '#C2255C',
  purple600: '#6741D9',
  gray200: '#E4E0EC',
  ink700: '#5A5270',
  pink100: '#FFE3EE',
  ink900: '#1C1530',
  ink600: '#6B637F', // darkened from the blueprint's #7D7591 to pass WCAG AA
  ink400: '#948BA8',
  lilac100: '#ECE6F6',
  lilac50: '#F7F5FB',
  white: '#FFFFFF',
  green500: '#12A150',
  green700: '#0B7A3B',
  green100: '#E3F6EA',
  orange500: '#E8890C',
  orange800: '#9A5800',
  orange100: '#FFF1DF',
  red500: '#D92D43',
  red700: '#B42336',
  red100: '#FDECEE',
  yellow500: '#FFCC33',
  yellow200: '#F3DF8C',
  yellow100: '#FFF7D6',
  yellow900: '#6B5200',
} as const;

export const colors = {
  primary: palette.purple500,
  primaryPressed: palette.purple700,
  primarySoft: palette.purple100,
  primaryMuted: palette.purple200,
  primaryLight: palette.purple300,
  accent: palette.pink500,
  accentSoft: palette.pink100,

  background: palette.lilac50,
  surface: palette.white,
  surfaceInverse: palette.ink900,
  border: palette.lilac100,

  text: palette.ink900,
  textMuted: palette.ink600,
  /** Disabled and decorative text only: fails AA for body copy. */
  textDisabled: palette.ink400,
  textOnPrimary: palette.white,
  textOnInverse: palette.white,
  token: palette.yellow500,
  disabled: palette.gray200,
  textOnDisabled: palette.ink700,

  success: palette.green500,
  successText: palette.green700,
  successSoft: palette.green100,
  warning: palette.orange500,
  warningText: palette.orange800,
  warningSoft: palette.orange100,
  danger: palette.red500,
  dangerText: palette.red700,
  dangerSoft: palette.red100,

  noteBackground: palette.yellow100,
  noteBorder: palette.yellow200,
  noteText: palette.yellow900,
} as const;

/** Background colours for initial-letter avatars. */
export const avatarColors = ['#9775FA', '#F783AC', '#4DABF7', '#FFA94D', '#38D9A9'] as const;

export const gradients = {
  /** Decoration only (logo): white text on the pink end is below AA. */
  brand: [palette.purple500, palette.pink500],
  /** Buttons and hero cards. White text passes AA across the whole gradient. */
  action: [palette.purple600, palette.pink700],
} as const;

export type ColorToken = keyof typeof colors;
