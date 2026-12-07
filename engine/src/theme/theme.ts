export interface ThemeTokens {
  colors: {
    bg: string;
    bgElevated: string;
    surface: string;
    surfaceMuted: string;
    border: string;
    borderStrong: string;
    text: string;
    textMuted: string;
    textSubtle: string;
    accent: string;
    accentSoft: string;
    secondary: string;
    success: string;
    warning: string;
    danger: string;
    disabledBg: string;
    disabledBorder: string;
    disabledText: string;
  };
  typography: {
    sans: string;
    mono: string;
    h1: number;
    h2: number;
    h3: number;
    body: number;
    caption: number;
    code: number;
  };
  radii: {
    sm: number;
    md: number;
    lg: number;
    xl: number;
    pill: number;
  };
  shadows: {
    card: string;
    pip: string;
    glow: (accent: string) => string;
  };
  motion: {
    enterSpring: {
      damping: number;
      stiffness: number;
      mass: number;
    };
    layoutSpring: {
      damping: number;
      stiffness: number;
      mass: number;
    };
    staggerSec: number;
    exitSec: number;
    edgeDrawSec: number;
  };
}

export const ACCENT_PRESETS: Record<string, string> = {
  antigravity: "#3B82F6", // Antigravity blue
  blue: "#3B82F6",
  claude: "#E07A5F",      // Claude warm orange / terracotta
  orange: "#F97316",
  purple: "#7C5CFF",
  emerald: "#10B981",
};

export const defaultAccent = ACCENT_PRESETS.antigravity;

export function resolveAccentColor(accentOverride?: string): string {
  if (!accentOverride) return defaultAccent;
  const key = accentOverride.toLowerCase().trim();
  return ACCENT_PRESETS[key] ?? accentOverride;
}

export function createTheme(accentOverride?: string): ThemeTokens {
  const accent = resolveAccentColor(accentOverride);
  return {
    colors: {
      bg: "#0B0E14",
      bgElevated: "#111622",
      surface: "#151B28",
      surfaceMuted: "#1C2436",
      border: "rgba(255, 255, 255, 0.10)",
      borderStrong: "rgba(255, 255, 255, 0.22)",
      text: "#F3F5F8",
      textMuted: "#A5B0C4",
      textSubtle: "#6E7B91",
      accent,
      accentSoft: `${accent}26`,
      secondary: "#38BDF8",
      success: "#34D399",
      warning: "#FBBF24",
      danger: "#F87171",
      disabledBg: "#121620",
      disabledBorder: "rgba(148, 163, 184, 0.22)",
      disabledText: "#64748B",
    },
    typography: {
      sans: "Inter, -apple-system, BlinkMacSystemFont, sans-serif",
      mono: "JetBrains Mono, ui-monospace, SFMono-Regular, monospace",
      h1: 64,
      h2: 44,
      h3: 30,
      body: 26,
      caption: 20,
      code: 22,
    },
    radii: {
      sm: 8,
      md: 14,
      lg: 20,
      xl: 28,
      pill: 9999,
    },
    shadows: {
      card: "0 20px 50px rgba(0, 0, 0, 0.45)",
      pip: "0 18px 40px rgba(0, 0, 0, 0.65)",
      glow: (c: string) => `0 0 32px ${c}55, 0 12px 30px rgba(0, 0, 0, 0.45)`,
    },
    motion: {
      enterSpring: { damping: 22, stiffness: 170, mass: 1 },
      layoutSpring: { damping: 24, stiffness: 190, mass: 1 },
      staggerSec: 0.12,
      exitSec: 0.35,
      edgeDrawSec: 0.85,
    },
  };
}
