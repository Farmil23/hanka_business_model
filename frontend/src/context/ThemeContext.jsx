import { createContext, useContext, useState, useEffect } from 'react';

export const THEME_TOKENS = {
  dark: {
    bgPage: '#050714',
    bgAdmin: '#05070f',
    bgChat: '#09090b',
    bgSection: '#070a18',
    bgSectionAlt: '#0a0d1c',
    bgFooter: '#02040a',
    bgSidebar: 'rgba(10, 15, 30, 0.45)',
    bgChatSidebar: 'rgba(24, 24, 27, 0.95)',
    bgCard: 'rgba(255, 255, 255, 0.03)',
    bgCardSolid: '#0f172a',
    bgCardHover: 'rgba(255, 255, 255, 0.06)',
    bgSubtle: 'rgba(255, 255, 255, 0.05)',
    bgCode: 'rgba(0, 0, 0, 0.35)',
    bgInput: 'rgba(0, 0, 0, 0.3)',
    bgInputSolid: '#050714',
    bgModal: '#0b1021',
    bgModalCard: '#18181b',
    bgOverlay: 'rgba(2, 6, 23, 0.85)',
    navBg: 'rgba(5, 7, 20, 0.85)',
    border: 'rgba(255, 255, 255, 0.09)',
    borderStrong: 'rgba(255, 255, 255, 0.2)',
    textMain: '#f8fafc',
    textBody: '#cbd5e1',
    textMuted: '#94a3b8',
    textFaint: '#64748b',
    cardShadow: '0 10px 30px -10px rgba(0, 0, 0, 0.5)',
    selectOptionBg: '#18181b',
    btnInvertBg: '#ffffff',
    btnInvertText: '#0f172a',
    accentSoftBg: 'rgba(59, 130, 246, 0.14)',
    accentText: '#60a5fa',
    heroOverlay: 'linear-gradient(to right, rgba(5,7,20,0.95) 0%, rgba(5,7,20,0.5) 60%, rgba(5,7,20,0.2) 100%)',
    heroCardBg: 'rgba(15, 23, 42, 0.72)',
    loginSplitOverlay: 'linear-gradient(135deg, rgba(0,0,0,0.65) 0%, rgba(0,0,0,0.35) 100%)',
    chartGrid: 'rgba(255, 255, 255, 0.06)',
    chartAxis: '#a1a1aa',
    tooltipBg: 'rgba(5, 7, 15, 0.92)'
  },
  light: {
    bgPage: '#f8fafc',
    bgAdmin: '#f1f5f9',
    bgChat: '#f8fafc',
    bgSection: '#ffffff',
    bgSectionAlt: '#f1f5f9',
    bgFooter: '#e2e8f0',
    bgSidebar: '#ffffff',
    bgChatSidebar: '#ffffff',
    bgCard: '#ffffff',
    bgCardSolid: '#ffffff',
    bgCardHover: '#f8fafc',
    bgSubtle: '#f1f5f9',
    bgCode: '#f1f5f9',
    bgInput: '#ffffff',
    bgInputSolid: '#ffffff',
    bgModal: '#ffffff',
    bgModalCard: '#ffffff',
    bgOverlay: 'rgba(15, 23, 42, 0.5)',
    navBg: 'rgba(255, 255, 255, 0.9)',
    border: '#e2e8f0',
    borderStrong: '#cbd5e1',
    textMain: '#0f172a',
    textBody: '#334155',
    textMuted: '#64748b',
    textFaint: '#94a3b8',
    cardShadow: '0 10px 30px -10px rgba(15, 23, 42, 0.08)',
    selectOptionBg: '#ffffff',
    btnInvertBg: '#0f172a',
    btnInvertText: '#ffffff',
    accentSoftBg: 'rgba(37, 99, 235, 0.1)',
    accentText: '#2563eb',
    heroOverlay: 'linear-gradient(to right, rgba(248,250,252,0.96) 0%, rgba(248,250,252,0.85) 58%, rgba(248,250,252,0.45) 100%)',
    heroCardBg: 'rgba(255, 255, 255, 0.9)',
    loginSplitOverlay: 'linear-gradient(135deg, rgba(15,23,42,0.68) 0%, rgba(15,23,42,0.42) 100%)',
    chartGrid: '#e2e8f0',
    chartAxis: '#64748b',
    tooltipBg: '#ffffff'
  }
};

const ThemeContext = createContext({
  theme: 'dark',
  isLight: false,
  toggleTheme: () => {},
  c: THEME_TOKENS.dark
});

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem('hanka_theme');
      return saved === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.style.colorScheme = theme;
    try {
      localStorage.setItem('hanka_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const isLight = theme === 'light';
  const c = isLight ? THEME_TOKENS.light : THEME_TOKENS.dark;

  return (
    <ThemeContext.Provider value={{ theme, isLight, toggleTheme, c }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
