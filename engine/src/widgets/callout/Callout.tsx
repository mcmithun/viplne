import React from "react";
import { Terminal, Info } from "lucide-react";
import { useTheme } from "../../theme/ThemeProvider";
import { useEnterExit } from "../../primitives/useEnterExit";
import type { CalloutProps } from "./schema";

const POSITION_STYLES: Record<CalloutProps["position"], React.CSSProperties> = {
  topLeft: { top: 64, left: 64 },
  topRight: { top: 64, right: 64 },
  bottomLeft: { bottom: 68, left: 64 },
  bottomRight: { bottom: 260, right: 64 },
  bottomCenter: { bottom: 68, left: "50%", transformOrigin: "center bottom" },
};

export const Callout: React.FC<CalloutProps> = ({
  variant = "text",
  label,
  text,
  command,
  position = "bottomCenter",
}) => {
  const theme = useTheme();
  const { opacity, translateY } = useEnterExit();
  const isCentered = position === "bottomCenter";

  const posStyle = POSITION_STYLES[position];
  const transform = isCentered
    ? `translateX(-50%) translateY(${translateY}px)`
    : `translateY(${translateY}px)`;

  if (variant === "command") {
    return (
      <div
        style={{
          position: "absolute",
          ...posStyle,
          transform,
          opacity,
          zIndex: 45,
          maxWidth: 1380,
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 8,
            padding: "16px 26px",
            borderRadius: theme.radii.md,
            backgroundColor: "rgba(11, 14, 20, 0.94)",
            border: `1.5px solid ${theme.colors.accent}`,
            boxShadow: theme.shadows.glow(theme.colors.accent),
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              color: theme.colors.accent,
              fontFamily: theme.typography.mono,
              fontSize: 15,
              fontWeight: 600,
              letterSpacing: 1,
              textTransform: "uppercase",
            }}
          >
            <Terminal size={16} />
            <span>{label ?? "Command"}</span>
          </div>
          <div
            style={{
              fontFamily: theme.typography.mono,
              fontSize: 25,
              fontWeight: 500,
              color: theme.colors.text,
              whiteSpace: "pre-wrap",
              wordBreak: "break-word",
              lineHeight: 1.35,
            }}
          >
            <span style={{ color: theme.colors.success, marginRight: 10 }}>$</span>
            {command}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        position: "absolute",
        ...posStyle,
        transform,
        opacity,
        zIndex: 45,
        maxWidth: 680,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          gap: 14,
          padding: "16px 22px",
          borderRadius: theme.radii.md,
          backgroundColor: "rgba(17, 22, 34, 0.92)",
          border: `1px solid ${theme.colors.borderStrong}`,
          borderLeft: `4px solid ${theme.colors.accent}`,
          boxShadow: theme.shadows.card,
        }}
      >
        <Info size={22} color={theme.colors.accent} style={{ marginTop: 3, flexShrink: 0 }} />
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          {label && (
            <div
              style={{
                fontFamily: theme.typography.mono,
                fontSize: 14,
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: 1,
                color: theme.colors.accent,
              }}
            >
              {label}
            </div>
          )}
          <div
            style={{
              fontSize: 23,
              fontWeight: 500,
              color: theme.colors.text,
              lineHeight: 1.35,
            }}
          >
            {text}
          </div>
        </div>
      </div>
    </div>
  );
};
