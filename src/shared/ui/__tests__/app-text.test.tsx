import { render, screen } from '@testing-library/react-native';

import { colors, ThemeProvider, typography } from '@/shared/theme';

import { AppText } from '../app-text';

describe('AppText', () => {
  it('applies the theme variant and colour', async () => {
    await render(
      <AppText variant="headline" color="primary">
        Live queue
      </AppText>,
    );

    expect(screen.getByText('Live queue')).toHaveStyle({
      fontSize: typography.headline.fontSize,
      color: colors.primary,
    });
  });

  it('defaults to body text inside the theme provider', async () => {
    await render(
      <ThemeProvider>
        <AppText>Aaj</AppText>
      </ThemeProvider>,
    );

    expect(screen.getByText('Aaj')).toHaveStyle({
      fontSize: typography.body.fontSize,
      color: colors.text,
    });
  });
});
