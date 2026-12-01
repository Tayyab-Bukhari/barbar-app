import { createContext, type ReactNode, useContext } from 'react';

import { theme, type Theme } from './theme';

const ThemeContext = createContext<Theme>(theme);

/** Version 1 ships the light theme only. A dark or per-salon theme plugs in here. */
export function ThemeProvider({ children, value = theme }: { children: ReactNode; value?: Theme }) {
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = (): Theme => useContext(ThemeContext);
