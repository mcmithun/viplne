import React from "react";
import { OffthreadVideo, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { RegionRect } from "../layouts/scenes";
import type { ResolvedZoom } from "../schema/build";
import { useTheme } from "../theme/ThemeProvider";

function resolveMediaSrc(src: string): string {
  if (!src) return "";
  if (src.startsWith("http://") || src.startsWith("https://")) {
    return src;
  }
  return staticFile(src);
}

function computeZoomTransform(
  frame: number,
  beatFrom: number,
  fps: number,
  zooms: ResolvedZoom[],
): { scale: number; originX: number; originY: number } {
  const localFrame = frame - beatFrom;
  for (const z of zooms) {
    const end = z.fromFrame + z.durationInFrames;
    if (localFrame >= z.fromFrame && localFrame <= end) {
      const ramp = Math.min(18, Math.floor(z.durationInFrames / 3));
      const zoomIn = spring({
        frame: Math.max(0, localFrame - z.fromFrame),
        fps,
        config: { damping: 24, stiffness: 160, mass: 1 },
        durationInFrames: Math.max(1, ramp),
      });
      const zoomOut =
        localFrame > end - ramp
          ? interpolate(localFrame, [end - ramp, end], [1, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })
          : 1;
      const t = Math.min(zoomIn, zoomOut);
      return {
        scale: 1 + (z.scale - 1) * t,
        originX: z.targetX * 100,
        originY: z.targetY * 100,
      };
    }
  }
  return { scale: 1, originX: 50, originY: 50 };
}

/**
 * Single persistent muted <OffthreadVideo> for clean_screen.mp4 (lockstep with camera).
 * Renders inside a styled rounded frame in scene_2 with smooth spring region zoom.
 */
export const CleanScreenVideo: React.FC<{
  src: string;
  rect: RegionRect;
  beatFrom: number;
  zooms: ResolvedZoom[];
  radius?: number;
}> = ({ src, rect, beatFrom, zooms, radius }) => {
  const theme = useTheme();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (!src) {
    return null;
  }

  const { scale, originX, originY } = computeZoomTransform(
    frame,
    beatFrom,
    fps,
    zooms,
  );

  return (
    <div
      style={{
        position: "absolute",
        left: rect.x,
        top: rect.y,
        width: rect.width,
        height: rect.height,
        borderRadius: radius ?? rect.radius,
        overflow: "hidden",
        opacity: rect.opacity,
        border: `1.5px solid ${theme.colors.borderStrong}`,
        boxShadow: theme.shadows.card,
        backgroundColor: "#05070B",
        zIndex: 12,
        pointerEvents: "none",
      }}
    >
      <OffthreadVideo
        src={resolveMediaSrc(src)}
        muted
        style={{
          width: "100%",
          height: "100%",
          objectFit: "contain",
          transformOrigin: `${originX}% ${originY}%`,
          transform: scale !== 1 ? `scale(${scale})` : undefined,
        }}
      />
    </div>
  );
};
