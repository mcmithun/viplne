import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Terminal } from "lucide-react";
import { useTheme } from "../../theme/ThemeProvider";
import { useEnterExit } from "../../primitives/useEnterExit";
import { Reveal } from "../../primitives/Reveal";
import type { TerminalPanelProps } from "./schema";

export const TerminalPanel: React.FC<TerminalPanelProps> = ({
  title = "zsh — terminal",
  eyebrow,
  heading,
  prompt = "$",
  charsPerSec = 32,
  commands,
}) => {
  const theme = useTheme();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { opacity } = useEnterExit();

  // Compute sequential timeline for typing + execution output per command
  const startDelayFrames = Math.round(fps * 0.45);
  const enterPauseFrames = Math.round(fps * 0.3);
  const lineIntervalFrames = Math.round(fps * 0.28);
  const gapBetweenCommands = Math.round(fps * 0.45);

  let cursorFrame = startDelayFrames;
  const schedules = commands.map((cmd) => {
    const typeFrames = Math.max(
      12,
      Math.ceil((cmd.command.length / charsPerSec) * fps),
    );
    const typeStart = cursorFrame;
    const typeEnd = typeStart + typeFrames;
    const outStart = typeEnd + enterPauseFrames;
    const outEnd = outStart + cmd.output.length * lineIntervalFrames;
    cursorFrame = outEnd + gapBetweenCommands;
    return { cmd, typeStart, typeEnd, outStart, outEnd };
  });

  const cursorBlinkOn = Math.floor(frame / Math.max(1, Math.round(fps * 0.35))) % 2 === 0;

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        opacity,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: "48px 56px",
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radii.lg,
        border: `1px solid ${theme.colors.borderStrong}`,
        boxShadow: theme.shadows.card,
        gap: 24,
      }}
    >
      {(eyebrow || heading) && (
        <div>
          {eyebrow && (
            <Reveal index={0}>
              <div
                style={{
                  fontFamily: theme.typography.mono,
                  fontSize: 17,
                  fontWeight: 600,
                  textTransform: "uppercase",
                  letterSpacing: 1.5,
                  color: theme.colors.accent,
                  marginBottom: 8,
                }}
              >
                {eyebrow}
              </div>
            </Reveal>
          )}
          {heading && (
            <Reveal index={1}>
              <h2
                style={{
                  margin: 0,
                  fontSize: 40,
                  fontWeight: 700,
                  color: theme.colors.text,
                  letterSpacing: -0.8,
                }}
              >
                {heading}
              </h2>
            </Reveal>
          )}
        </div>
      )}

      {/* macOS-style terminal window */}
      <div
        style={{
          flex: 1,
          minHeight: 320,
          maxHeight: 620,
          display: "flex",
          flexDirection: "column",
          borderRadius: theme.radii.md,
          overflow: "hidden",
          backgroundColor: "#090C12",
          border: `1.5px solid ${theme.colors.accent}88`,
          boxShadow: theme.shadows.glow(theme.colors.accent),
        }}
      >
        {/* Title bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "14px 20px",
            backgroundColor: "#111622",
            borderBottom: `1px solid ${theme.colors.border}`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
            <div style={{ width: 13, height: 13, borderRadius: "50%", backgroundColor: "#FF5F56" }} />
            <div style={{ width: 13, height: 13, borderRadius: "50%", backgroundColor: "#FFBD2E" }} />
            <div style={{ width: 13, height: 13, borderRadius: "50%", backgroundColor: "#27C93F" }} />
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              fontFamily: theme.typography.mono,
              fontSize: 15,
              color: theme.colors.textMuted,
            }}
          >
            <Terminal size={15} color={theme.colors.accent} />
            <span>{title}</span>
          </div>
          <div style={{ width: 54 }} />
        </div>

        {/* Terminal body */}
        <div
          style={{
            flex: 1,
            padding: "28px 30px",
            fontFamily: theme.typography.mono,
            fontSize: 23,
            lineHeight: 1.55,
            display: "flex",
            flexDirection: "column",
            gap: 20,
            overflow: "hidden",
          }}
        >
          {schedules.map(({ cmd, typeStart, typeEnd, outStart }, cIdx) => {
            if (frame < typeStart) return null;

            const typedChars = Math.min(
              cmd.command.length,
              Math.floor(
                interpolate(frame, [typeStart, typeEnd], [0, cmd.command.length], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                }),
              ),
            );
            const visibleCmd = cmd.command.slice(0, typedChars);
            const isTypingThis = frame >= typeStart && frame < outStart;
            const isDoneAndLast =
              cIdx === schedules.length - 1 &&
              frame >= outStart + cmd.output.length * lineIntervalFrames;

            return (
              <div key={cIdx} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ wordBreak: "break-word", whiteSpace: "pre-wrap" }}>
                  <span style={{ color: theme.colors.accent, fontWeight: 700, marginRight: 12 }}>
                    {prompt}
                  </span>
                  <span style={{ color: theme.colors.text, fontWeight: 500 }}>
                    {visibleCmd}
                  </span>
                  {isTypingThis && (
                    <span
                      style={{
                        display: "inline-block",
                        width: 12,
                        height: 24,
                        marginLeft: 4,
                        verticalAlign: "middle",
                        backgroundColor: cursorBlinkOn ? theme.colors.accent : "transparent",
                      }}
                    />
                  )}
                </div>

                {frame >= outStart && cmd.output.length > 0 && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 4, paddingLeft: 18 }}>
                    {cmd.output.map((line, lIdx) => {
                      const lineFrame = outStart + lIdx * lineIntervalFrames;
                      if (frame < lineFrame) return null;
                      const lineOpacity = interpolate(
                        frame,
                        [lineFrame, lineFrame + 6],
                        [0, 1],
                        { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
                      );
                      const isSuccess =
                        line.startsWith("✓") ||
                        line.startsWith("✔") ||
                        /installed|ready|listening|started/i.test(line);
                      return (
                        <div
                          key={lIdx}
                          style={{
                            opacity: lineOpacity,
                            fontSize: 19,
                            color: isSuccess
                              ? theme.colors.success
                              : theme.colors.textMuted,
                          }}
                        >
                          {line}
                        </div>
                      );
                    })}
                  </div>
                )}

                {isDoneAndLast && (
                  <div style={{ marginTop: 4 }}>
                    <span style={{ color: theme.colors.accent, fontWeight: 700, marginRight: 12 }}>
                      {prompt}
                    </span>
                    <span
                      style={{
                        display: "inline-block",
                        width: 12,
                        height: 22,
                        verticalAlign: "middle",
                        backgroundColor: cursorBlinkOn ? theme.colors.accent : "transparent",
                      }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
