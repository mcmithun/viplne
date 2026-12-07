import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { useTheme } from "../theme/ThemeProvider";
import { secToFrames } from "./timing";

export const Reveal: React.FC<{
  delaySec?: number;
  index?: number;
  risePx?: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ delaySec = 0, index = 0, risePx = 22, style, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = useTheme();

  const totalDelayFrames = secToFrames(
    delaySec + index * theme.motion.staggerSec,
    fps,
  );

  const progress = spring({
    frame: Math.max(0, frame - totalDelayFrames),
    fps,
    config: theme.motion.enterSpring,
  });

  const translateY = interpolate(progress, [0, 1], [risePx, 0]);

  return (
    <div
      style={{
        opacity: progress,
        transform: `translateY(${translateY}px)`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};
