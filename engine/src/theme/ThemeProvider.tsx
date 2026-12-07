import React, { createContext, useContext, useMemo } from "react";
import { createTheme, type ThemeTokens } from "./theme";
import { fontFamilies } from "./fonts";

const ThemeContext = createContext<ThemeTokens>(createTheme());

export const ThemeProvider: React.FC<{
  accent?: string;
  children: React.ReactNode;
}> = ({ accent, children }) => {
  const theme = useMemo(() => {
    const t = createTheme(accent);
    return {
      ...t,
      typography: {
        ...t.typography,
        sans: fontFamilies.sans,
        mono: fontFamilies.mono,
      },
    };
  }, [accent]);

  const cssVars = useMemo(
    () =>
      ({
        "--vp-bg": theme.colors.bg,
        "--vp-surface": theme.colors.surface,
        "--vp-border": theme.colors.border,
        "--vp-text": theme.colors.text,
        "--vp-text-muted": theme.colors.textMuted,
        "--vp-accent": theme.colors.accent,
        "--vp-accent-soft": theme.colors.accentSoft,
        "--vp-font-sans": theme.typography.sans,
        "--vp-font-mono": theme.typography.mono,
      }) as React.CSSProperties,
    [theme],
  );

  return (
    <ThemeContext.Provider value={theme}>
      <div
        style={{
          ...cssVars,
          width: "100%",
          height: "100%",
          fontFamily: theme.typography.sans,
          color: theme.colors.text,
        }}
      >
        {children}
      </div>
    </ThemeContext.Provider>
  );
};

export function useTheme(): ThemeTokens {
  return useContext(ThemeContext);
}
