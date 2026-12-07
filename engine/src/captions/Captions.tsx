import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import type { CaptionPage } from "../schema/build";
import { useTheme } from "../theme/ThemeProvider";

export const Captions: React.FC<{
  enabled: boolean;
  style?: "pill" | "minimal";
  pages: CaptionPage[];
}> = ({ enabled, style = "pill", pages }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = useTheme();

  if (!enabled || pages.length === 0) {
    return null;
  }

  const nowMs = (frame / fps) * 1000;
  const activePage = pages.find(
    (p) => nowMs >= p.startMs && nowMs <= p.startMs + p.durationMs,
  );

  if (!activePage) {
    return null;
  }

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 42,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
        zIndex: 50,
      }}
    >
      <div
        style={{
          maxWidth: 1120,
          padding: style === "pill" ? "14px 28px" : "8px 16px",
          borderRadius: style === "pill" ? theme.radii.pill : theme.radii.md,
          backgroundColor:
            style === "pill" ? "rgba(11, 14, 20, 0.86)" : "rgba(11, 14, 20, 0.6)",
          border:
            style === "pill" ? `1px solid ${theme.colors.borderStrong}` : "none",
          boxShadow: theme.shadows.card,
          fontFamily: theme.typography.sans,
          fontSize: 30,
          fontWeight: 600,
          lineHeight: 1.3,
          textAlign: "center",
        }}
      >
        {activePage.tokens.map((tok, i) => {
          const isCurrent = nowMs >= tok.fromMs && nowMs <= tok.toMs;
          return (
            <span
              key={`${tok.fromMs}-${i}`}
              style={{
                color: isCurrent ? theme.colors.accent : theme.colors.text,
              }}
            >
              {tok.text}
            </span>
          );
        })}
      </div>
    </div>
  );
};
