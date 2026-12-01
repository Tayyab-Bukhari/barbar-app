import { colors, type ColorToken, gradients } from '../colors';

const luminance = (hex: string): number => {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => {
    const channel = parseInt(hex.slice(i, i + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a: string, b: string): number => {
  const [dark = 0, light = 0] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
};

const pairs: [ColorToken, ColorToken][] = [
  ['text', 'background'],
  ['text', 'surface'],
  ['textMuted', 'background'],
  ['textMuted', 'surface'],
  ['textOnPrimary', 'primary'],
  ['textOnInverse', 'surfaceInverse'],
  ['token', 'surfaceInverse'],
  ['primary', 'surface'],
  ['primaryPressed', 'primarySoft'],
  ['successText', 'successSoft'],
  ['warningText', 'warningSoft'],
  ['dangerText', 'dangerSoft'],
  ['noteText', 'noteBackground'],
  ['textOnDisabled', 'disabled'],
  ['textOnPrimary', 'primaryPressed'],
  ['dangerText', 'surface'],
];

describe('theme contrast (WCAG AA, 4.5:1)', () => {
  it.each(pairs)('%s on %s', (foreground, background) => {
    expect(contrast(colors[foreground], colors[background])).toBeGreaterThanOrEqual(4.5);
  });
});

describe('action gradient', () => {
  const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

  it.each([0, 0.25, 0.5, 0.75, 1])('keeps white text readable at %p', (position) => {
    const [start = [], end = []] = gradients.action.map(channels);
    const mixed = start
      .map((from, i) => Math.round(from + ((end[i] ?? 0) - from) * position))
      .map((value) => value.toString(16).padStart(2, '0'))
      .join('');

    expect(contrast(colors.textOnPrimary, `#${mixed}`)).toBeGreaterThanOrEqual(4.5);
  });
});
