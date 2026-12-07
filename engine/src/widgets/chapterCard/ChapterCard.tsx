import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { useTheme } from "../../theme/ThemeProvider";
import { Reveal } from "../../primitives/Reveal";
import { useEnterExit } from "../../primitives/useEnterExit";
import type { ChapterCardProps } from "./schema";

export const ChapterCard: React.FC<ChapterCardProps> = ({
  kicker,
  chapterNumber,
  title,
  subtitle,
  variant = "chapter",
}) => {
  const theme = useTheme();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { opacity } = useEnterExit();

  const barProgress = spring({
    frame,
    fps,
    config: theme.motion.enterSpring,
  });

  const barWidth = interpolate(barProgress, [0, 1], [0, variant === "title" ? 140 : 88]);
  const badgeText =
    kicker ?? (chapterNumber !== undefined ? `PART ${String(chapterNumber).padStart(2, "0")}` : undefined);

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        opacity,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: variant === "title" ? "72px 88px" : "60px 76px",
        background:
          variant === "title"
            ? `linear-gradient(135deg, ${theme.colors.bgElevated}F2 0%, ${theme.colors.bg}E6 100%)`
            : theme.colors.surface,
        borderRadius: theme.radii.lg,
        border: `1px solid ${theme.colors.borderStrong}`,
        boxShadow: theme.shadows.card,
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: -120,
          right: -120,
          width: 420,
          height: 420,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${theme.colors.accent}33 0%, transparent 70%)`,
          pointerEvents: "none",
        }}
      />

      {badgeText && (
        <Reveal index={0}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              padding: "8px 18px",
              borderRadius: theme.radii.pill,
              backgroundColor: theme.colors.accentSoft,
              border: `1px solid ${theme.colors.accent}66`,
              color: theme.colors.accent,
              fontFamily: theme.typography.mono,
              fontSize: 18,
              fontWeight: 600,
              letterSpacing: 1.4,
              textTransform: "uppercase",
              marginBottom: 28,
            }}
          >
            {badgeText}
          </div>
        </Reveal>
      )}

      <div
        style={{
          width: barWidth,
          height: 6,
          borderRadius: theme.radii.pill,
          backgroundColor: theme.colors.accent,
          marginBottom: 28,
        }}
      />

      <Reveal index={1}>
        <h1
          style={{
            margin: 0,
            fontSize: variant === "title" ? 68 : 54,
            fontWeight: 800,
            lineHeight: 1.1,
            letterSpacing: -1.5,
            color: theme.colors.text,
            maxWidth: 1120,
          }}
        >
          {title}
        </h1>
      </Reveal>

      {subtitle && (
        <Reveal index={2}>
          <p
            style={{
              margin: "24px 0 0 0",
              fontSize: 28,
              fontWeight: 400,
              lineHeight: 1.4,
              color: theme.colors.textMuted,
              maxWidth: 980,
            }}
          >
            {subtitle}
          </p>
        </Reveal>
      )}
    </div>
  );
};
