import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { useTheme } from "../theme/ThemeProvider";
import { secToFrames } from "./timing";

export function useEnterExit(options?: {
  delaySec?: number;
  exitSec?: number;
  disableExit?: boolean;
}) {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const theme = useTheme();

  const delayFrames = secToFrames(options?.delaySec ?? 0, fps);
  const exitFrames = secToFrames(
    options?.exitSec ?? theme.motion.exitSec,
    fps,
  );

  const enter = spring({
    frame: Math.max(0, frame - delayFrames),
    fps,
    config: theme.motion.enterSpring,
  });

  const exit =
    options?.disableExit || exitFrames <= 0 || durationInFrames <= exitFrames * 2
      ? 1
      : interpolate(
          frame,
          [durationInFrames - exitFrames, durationInFrames],
          [1, 0],
          {
            easing: Easing.in(Easing.cubic),
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          },
        );

  return {
    enter,
    exit,
    opacity: Math.min(enter, exit),
    translateY: interpolate(enter, [0, 1], [24, 0]),
  };
}
