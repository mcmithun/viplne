import React from "react";
import { useTheme } from "../../theme/ThemeProvider";
import { useEnterExit } from "../../primitives/useEnterExit";
import { Reveal } from "../../primitives/Reveal";
import { GraphEngine } from "../../graph/GraphEngine";
import type { DataFlowProps } from "./schema";

export const DataFlow: React.FC<DataFlowProps> = ({
  title,
  subtitle,
  pulse = true,
  resolved,
}) => {
  const theme = useTheme();
  const { opacity } = useEnterExit();

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        opacity,
        display: "flex",
        flexDirection: "column",
        padding: "44px 56px",
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radii.lg,
        border: `1px solid ${theme.colors.borderStrong}`,
        boxShadow: theme.shadows.card,
        gap: 20,
      }}
    >
      {(title || subtitle) && (
        <div>
          {title && (
            <Reveal index={0}>
              <h2
                style={{
                  margin: 0,
                  fontSize: 40,
                  fontWeight: 700,
                  color: theme.colors.text,
                  letterSpacing: -0.8,
                }}
              >
                {title}
              </h2>
            </Reveal>
          )}
          {subtitle && (
            <Reveal index={1}>
              <p
                style={{
                  margin: "8px 0 0 0",
                  fontSize: 22,
                  color: theme.colors.textMuted,
                }}
              >
                {subtitle}
              </p>
            </Reveal>
          )}
        </div>
      )}

      <div style={{ flex: 1, minHeight: 0, width: "100%" }}>
        {resolved ? (
          <GraphEngine resolved={resolved} pulse={pulse} />
        ) : (
          <div
            style={{
              width: "100%",
              height: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: theme.colors.textMuted,
              fontFamily: theme.typography.mono,
            }}
          >
            Run `vp compile` to compute elkjs graph layout.
          </div>
        )}
      </div>
    </div>
  );
};
