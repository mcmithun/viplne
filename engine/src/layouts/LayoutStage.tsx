import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { ResolvedBeat } from "../schema/build";
import { SCENES, lerp, lerpRect, type SceneLayoutSpec } from "./scenes";
import { useTheme } from "../theme/ThemeProvider";

export function useInterpolatedScene(beats: ResolvedBeat[]): {
  activeBeat: ResolvedBeat;
  layout: SceneLayoutSpec;
  cameraPunch: number;
} {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = useTheme();

  let activeIndex = 0;
  for (let i = 0; i < beats.length; i++) {
    if (frame >= beats[i].from) {
      activeIndex = i;
    } else {
      break;
    }
  }

  const activeBeat = beats[activeIndex];
  const prevBeat = activeIndex > 0 ? beats[activeIndex - 1] : activeBeat;

  const target = SCENES[activeBeat.scene];
  const prev = SCENES[prevBeat.scene];

  if (activeIndex === 0) {
    return {
      activeBeat,
      layout: target,
      cameraPunch: activeBeat.cameraPunch ?? 1.0,
    };
  }

  const morph = spring({
    frame: Math.max(0, frame - activeBeat.from),
    fps,
    config: theme.motion.layoutSpring,
    durationInFrames: 18,
  });

  const cameraPunch =
    activeBeat.scene === prevBeat.scene
      ? activeBeat.cameraPunch ?? 1.0 // Instant punch across cut boundary to mask jump cut
      : lerp(prevBeat.cameraPunch ?? 1.0, activeBeat.cameraPunch ?? 1.0, morph);

  return {
    activeBeat,
    layout: {
      camera: lerpRect(prev.camera, target.camera, morph),
      stage: lerpRect(prev.stage, target.stage, morph),
      screen: lerpRect(prev.screen, target.screen, morph),
    },
    cameraPunch,
  };
}

export const StageBackdrop: React.FC<{
  backdrop?: "gradient" | "solid" | "mesh";
}> = ({ backdrop = "gradient" }) => {
  const theme = useTheme();
  const bgImage =
    backdrop === "solid"
      ? "none"
      : backdrop === "mesh"
        ? `radial-gradient(circle at 15% 20%, ${theme.colors.accent}2E 0%, transparent 48%), radial-gradient(circle at 82% 78%, ${theme.colors.secondary}26 0%, transparent 50%), radial-gradient(circle at 50% 50%, ${theme.colors.bgElevated} 0%, ${theme.colors.bg} 100%)`
        : `radial-gradient(circle at 20% 15%, ${theme.colors.accent}1C 0%, transparent 45%), radial-gradient(circle at 85% 80%, ${theme.colors.secondary}14 0%, transparent 45%), linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px)`;

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        backgroundColor: theme.colors.bg,
        backgroundImage: bgImage,
        backgroundSize:
          backdrop === "gradient"
            ? "100% 100%, 100% 100%, 48px 48px, 48px 48px"
            : "100% 100%",
        zIndex: 0,
      }}
    />
  );
};
