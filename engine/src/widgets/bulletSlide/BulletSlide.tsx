import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import { useTheme } from "../../theme/ThemeProvider";
import { Reveal } from "../../primitives/Reveal";
import { useEnterExit } from "../../primitives/useEnterExit";
import type { BulletSlideProps } from "./schema";

export const BulletSlide: React.FC<BulletSlideProps> = ({
  eyebrow,
  heading,
  items,
}) => {
  const theme = useTheme();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { opacity } = useEnterExit();

  // Determine which bullet is currently being spoken based on resolved highlightFromFrame
  const hasAnyCue = items.some((it) => it.highlightFromFrame !== undefined);
  let activeIdx = -1;
  if (hasAnyCue) {
    for (let i = 0; i < items.length; i++) {
      const f = items[i].highlightFromFrame;
      if (f !== undefined && frame >= f) {
        activeIdx = i;
      }
    }
  }

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        opacity,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: "52px 64px",
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radii.lg,
        border: `1px solid ${theme.colors.borderStrong}`,
        boxShadow: theme.shadows.card,
        gap: 26,
      }}
    >
      <div>
        {eyebrow && (
          <Reveal index={0}>
            <div
              style={{
                fontFamily: theme.typography.mono,
                fontSize: 18,
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: 1.5,
                color: theme.colors.accent,
                marginBottom: 12,
              }}
            >
              {eyebrow}
            </div>
          </Reveal>
        )}
        <Reveal index={1}>
          <h2
            style={{
              margin: 0,
              fontSize: 44,
              fontWeight: 700,
              letterSpacing: -1,
              color: theme.colors.text,
              lineHeight: 1.15,
            }}
          >
            {heading}
          </h2>
        </Reveal>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {items.map((item, idx) => {
          const isActive = idx === activeIdx;
          const isDimmed = activeIdx !== -1 && !isActive;
          const glowSpring = isActive
            ? spring({
                frame: Math.max(0, frame - (item.highlightFromFrame ?? 0)),
                fps,
                config: { damping: 20, stiffness: 180, mass: 1 },
              })
            : 0;
          const scale = 1 + 0.018 * glowSpring;

          return (
            <Reveal key={`${item.title}-${idx}`} index={idx + 2}>
              <div
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 18,
                  padding: "18px 24px",
                  borderRadius: theme.radii.md,
                  backgroundColor: isActive
                    ? `${theme.colors.accent}1A`
                    : theme.colors.bgElevated,
                  border: isActive
                    ? `2px solid ${theme.colors.accent}`
                    : `1px solid ${theme.colors.border}`,
                  boxShadow: isActive
                    ? theme.shadows.glow(theme.colors.accent)
                    : "none",
                  opacity: isDimmed ? 0.58 : 1,
                  transform: `scale(${scale})`,
                  transformOrigin: "left center",
                }}
              >
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: theme.radii.sm,
                    backgroundColor: isActive
                      ? theme.colors.accent
                      : theme.colors.accentSoft,
                    border: `1px solid ${theme.colors.accent}88`,
                    color: isActive ? "#0B0E14" : theme.colors.accent,
                    fontFamily: theme.typography.mono,
                    fontSize: 18,
                    fontWeight: 800,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    marginTop: 2,
                  }}
                >
                  {idx + 1}
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <div
                    style={{
                      fontSize: 26,
                      fontWeight: isActive ? 700 : 600,
                      color: theme.colors.text,
                      lineHeight: 1.25,
                    }}
                  >
                    {item.title}
                  </div>
                  {item.detail && (
                    <div
                      style={{
                        fontSize: 20,
                        color: isActive
                          ? theme.colors.text
                          : theme.colors.textMuted,
                        lineHeight: 1.35,
                      }}
                    >
                      {item.detail}
                    </div>
                  )}
                </div>
              </div>
            </Reveal>
          );
        })}
      </div>
    </div>
  );
};
