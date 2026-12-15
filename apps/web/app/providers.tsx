'use client';

import { createContext, useEffect, useState, type ReactNode } from 'react';
import { saveTheme, watchTheme, type Theme } from '@/lib/theme';

import { I18nProvider } from '@/lib/i18n';
import { TrpcProvider } from './trpc';

export const ThemeContext = createContext<{
  theme: Theme;
  changeTheme: (theme: Theme) => void;
}>({ theme: 'system', changeTheme: () => {} });

export function Providers({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>('system');
  useEffect(() => watchTheme(setTheme), []);

  function changeTheme(choice: Theme) {
    saveTheme(choice);
    setTheme(choice);
  }

  return (
    <ThemeContext.Provider value={{ theme, changeTheme }}>
      <I18nProvider>
        <TrpcProvider>{children}</TrpcProvider>
      </I18nProvider>
    </ThemeContext.Provider>
  );
}
