import React from "react";
import type {
  GraphEntityState,
  ResolvedGraphEdge,
} from "../widgets/dataFlow/schema";
import type { ThemeTokens } from "../theme/theme";

function polylineLength(pts: Array<{ x: number; y: number }>): number {
  let len = 0;
  for (let i = 1; i < pts.length; i++) {
    len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  }
  return len;
}

function pointAtFraction(
  pts: Array<{ x: number; y: number }>,
  fraction: number,
): { x: number; y: number } {
  if (pts.length === 0) return { x: 0, y: 0 };
  if (pts.length === 1) return pts[0];
  const total = polylineLength(pts);
  if (total === 0) return pts[0];
  let target = Math.max(0, Math.min(1, fraction)) * total;
  for (let i = 1; i < pts.length; i++) {
    const segLen = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    if (target <= segLen || i === pts.length - 1) {
      const t = segLen > 0 ? target / segLen : 0;
      return {
        x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * t,
        y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * t,
      };
    }
    target -= segLen;
  }
  return pts[pts.length - 1];
}

function buildPathD(pts: Array<{ x: number; y: number }>): string {
  if (pts.length === 0) return "";
  return pts
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");
}

export const GraphEdgeView: React.FC<{
  edge: ResolvedGraphEdge;
  state: GraphEntityState;
  drawProgress: number;
  pulsePhase: number;
  pulse: boolean;
  theme: ThemeTokens;
}> = ({ edge, state, drawProgress, pulsePhase, pulse, theme }) => {
  if (state === "hidden" || edge.points.length < 2) {
    return null;
  }

  const totalLen = Math.max(1, polylineLength(edge.points));
  const isActive = state === "active";
  const isDisabled = state === "disabled";

  const stroke = isDisabled
    ? theme.colors.disabledText
    : isActive
      ? theme.colors.accent
      : theme.colors.borderStrong;

  const opacity = isDisabled ? 0.35 : 1;
  const d = buildPathD(edge.points);
  const dashOffset = totalLen * (1 - Math.max(0, Math.min(1, drawProgress)));
  const markerId = isDisabled
    ? "url(#vp-arrow-disabled)"
    : isActive
      ? "url(#vp-arrow-active)"
      : "url(#vp-arrow-idle)";

  const mid = pointAtFraction(edge.points, 0.5);
  const pulsePos = pointAtFraction(edge.points, pulsePhase);

  return (
    <g opacity={opacity}>
      <path
        d={d}
        fill="none"
        stroke={stroke}
        strokeWidth={isActive ? 3 : 2}
        strokeDasharray={
          edge.dashed || isDisabled ? "8 8" : `${totalLen} ${totalLen}`
        }
        strokeDashoffset={edge.dashed || isDisabled ? 0 : dashOffset}
        markerEnd={drawProgress > 0.85 ? markerId : undefined}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {pulse && isActive && drawProgress >= 0.98 && (
        <circle
          cx={pulsePos.x}
          cy={pulsePos.y}
          r={5.5}
          fill={theme.colors.accent}
          stroke={theme.colors.text}
          strokeWidth={1.5}
        />
      )}

      {edge.label && drawProgress > 0.5 && (
        <g transform={`translate(${mid.x}, ${mid.y - 14})`}>
          <rect
            x={-(edge.label.length * 4.8 + 12)}
            y={-13}
            width={edge.label.length * 9.6 + 24}
            height={24}
            rx={12}
            fill={theme.colors.bgElevated}
            stroke={stroke}
            strokeWidth={1}
          />
          <text
            x={0}
            y={3}
            textAnchor="middle"
            fill={isDisabled ? theme.colors.disabledText : theme.colors.textMuted}
            fontSize={13}
            fontFamily={theme.typography.mono}
            fontWeight={600}
          >
            {edge.label}
          </text>
        </g>
      )}
    </g>
  );
};
