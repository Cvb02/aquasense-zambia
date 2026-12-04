import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type WebTheme = 'light' | 'dark' | 'sun';

interface ThemeCtxType {
  theme: WebTheme;
  setTheme: (t: WebTheme) => void;
}

const STORAGE_KEY = 'aq-theme';

const ThemeCtx = createContext<ThemeCtxType>({
  theme: 'light',
  setTheme: () => {},
});

function applyTheme(t: WebTheme) {
  const html = document.documentElement;
  html.classList.remove('dark', 'sun');
  if (t !== 'light') html.classList.add(t);
}

function getInitialTheme(): WebTheme {
  try {
    const stored = localStorage.getItem(STORAGE_KEY) as WebTheme | null;
    if (stored === 'light' || stored === 'dark' || stored === 'sun') return stored;
  } catch {}
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<WebTheme>(getInitialTheme);

  useEffect(() => {
    applyTheme(theme);
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {}
  }, [theme]);

  const setTheme = (t: WebTheme) => setThemeState(t);

  return <ThemeCtx.Provider value={{ theme, setTheme }}>{children}</ThemeCtx.Provider>;
}

export const useWebTheme = () => useContext(ThemeCtx);
