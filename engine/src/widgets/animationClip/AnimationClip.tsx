import React from "react";
import { OffthreadVideo, staticFile } from "remotion";
import { Film, Sparkles } from "lucide-react";
import { useTheme } from "../../theme/ThemeProvider";
import { useEnterExit } from "../../primitives/useEnterExit";
import type { AnimationClipProps } from "./schema";

export const AnimationClip: React.FC<AnimationClipProps> = ({
  clip,
  status,
  engine,
  brief,
  resolved,
}) => {
  const theme = useTheme();
  const { opacity } = useEnterExit();
  const readyToPlay = Boolean(resolved?.clipExists) && status === "ready";

  if (readyToPlay) {
    return (
      <div
        style={{
          width: "100%",
          height: "100%",
          opacity,
          borderRadius: theme.radii.lg,
          overflow: "hidden",
          border: `1px solid ${theme.colors.borderStrong}`,
          boxShadow: theme.shadows.card,
          backgroundColor: theme.colors.bg,
        }}
      >
        <OffthreadVideo
          src={staticFile(clip)}
          muted
          style={{ width: "100%", height: "100%", objectFit: "contain" }}
        />
      </div>
    );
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
        gap: 24,
        padding: "52px 64px",
        backgroundColor: theme.colors.bgElevated,
        borderRadius: theme.radii.lg,
        border: `2px dashed ${theme.colors.accent}88`,
        boxShadow: theme.shadows.card,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "8px 16px",
            borderRadius: theme.radii.pill,
            backgroundColor: theme.colors.accentSoft,
            color: theme.colors.accent,
            fontFamily: theme.typography.mono,
            fontSize: 16,
            fontWeight: 700,
            textTransform: "uppercase",
          }}
        >
          <Sparkles size={16} />
          <span>{engine} clip pending</span>
        </div>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            color: theme.colors.textMuted,
            fontFamily: theme.typography.mono,
            fontSize: 16,
          }}
        >
          <Film size={16} />
          <span>{clip}</span>
        </div>
      </div>

      <div
        style={{
          fontSize: 25,
          lineHeight: 1.45,
          color: theme.colors.text,
          whiteSpace: "pre-wrap",
          maxWidth: 1200,
        }}
      >
        {brief.trim()}
      </div>

      {resolved && resolved.cues.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 8 }}>
          {resolved.cues.map((cue) => (
            <div
              key={cue.id}
              style={{
                padding: "8px 16px",
                borderRadius: theme.radii.sm,
                backgroundColor: theme.colors.surface,
                border: `1px solid ${theme.colors.border}`,
                fontFamily: theme.typography.mono,
                fontSize: 16,
                color: theme.colors.textMuted,
              }}
            >
              <span style={{ color: theme.colors.accent, fontWeight: 700 }}>
                {cue.atSec.toFixed(1)}s
              </span>{" "}
              {cue.id}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
