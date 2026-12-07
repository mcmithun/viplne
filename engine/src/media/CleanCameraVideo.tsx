import React from "react";
import { OffthreadVideo, staticFile } from "remotion";
import type { RegionRect } from "../layouts/scenes";
import { useTheme } from "../theme/ThemeProvider";

function resolveMediaSrc(src: string): string {
  if (!src) return "";
  if (src.startsWith("http://") || src.startsWith("https://")) {
    return src;
  }
  return staticFile(src);
}

/**
 * Single persistent <OffthreadVideo> for clean_camera.mp4 (master audio track).
 * Mounted once for the entire episode so voiceover audio never restarts across scene switches.
 */
export const CleanCameraVideo: React.FC<{
  src: string;
  rect: RegionRect;
  punchScale?: number;
}> = ({ src, rect, punchScale = 1.0 }) => {
  const theme = useTheme();
  const isFramed = rect.radius > 0;

  if (!src) {
    return null;
  }

  return (
    <div
      style={{
        position: "absolute",
        left: rect.x,
        top: rect.y,
        width: rect.width,
        height: rect.height,
        borderRadius: rect.radius,
        overflow: "hidden",
        opacity: rect.opacity,
        border: isFramed
          ? `2px solid ${rect.isPip ? theme.colors.accent : theme.colors.borderStrong}`
          : "none",
        boxShadow: isFramed ? theme.shadows.pip : "none",
        zIndex: rect.isPip ? 35 : 15,
      }}
    >
      <OffthreadVideo
        src={resolveMediaSrc(src)}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          transform: punchScale !== 1.0 ? `scale(${punchScale})` : undefined,
        }}
      />
    </div>
  );
};
