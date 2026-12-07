import React from "react";
import {
  Box,
  Brain,
  Cpu,
  Database,
  Globe,
  Layers,
  Server,
  Sparkles,
  Terminal,
  User,
  Wrench,
} from "lucide-react";
import type {
  GraphEntityState,
  GraphNodeIcon,
  ResolvedGraphNode,
} from "../widgets/dataFlow/schema";
import type { ThemeTokens } from "../theme/theme";

const ICONS: Record<GraphNodeIcon, React.FC<{ size?: number; color?: string }>> = {
  server: Server,
  cpu: Cpu,
  brain: Brain,
  user: User,
  wrench: Wrench,
  database: Database,
  globe: Globe,
  terminal: Terminal,
  sparkles: Sparkles,
  layers: Layers,
  box: Box,
};

function resolveAccentColor(
  accent: ResolvedGraphNode["accent"],
  theme: ThemeTokens,
): string {
  switch (accent) {
    case "secondary":
      return theme.colors.secondary;
    case "success":
      return theme.colors.success;
    case "warning":
      return theme.colors.warning;
    case "danger":
      return theme.colors.danger;
    default:
      return theme.colors.accent;
  }
}

export const GraphNodeView: React.FC<{
  node: ResolvedGraphNode;
  state: GraphEntityState;
  enterProgress: number;
  theme: ThemeTokens;
}> = ({ node, state, enterProgress, theme }) => {
  if (state === "hidden" && enterProgress <= 0.01) {
    return null;
  }

  const accentColor = resolveAccentColor(node.accent, theme);
  const isActive = state === "active";
  const isDisabled = state === "disabled";

  const opacity = isDisabled ? 0.48 * enterProgress : enterProgress;
  const fill = isDisabled
    ? theme.colors.disabledBg
    : isActive
      ? theme.colors.surface
      : theme.colors.bgElevated;
  const stroke = isDisabled
    ? theme.colors.disabledBorder
    : isActive
      ? accentColor
      : theme.colors.borderStrong;
  const strokeWidth = isActive ? 2.5 : 1.5;
  const textColor = isDisabled ? theme.colors.disabledText : theme.colors.text;

  const IconComp = node.icon ? ICONS[node.icon] : undefined;
  const cx = node.x + node.width / 2;
  const cy = node.y + node.height / 2;
  const scale = 0.92 + 0.08 * enterProgress;

  return (
    <g
      opacity={opacity}
      transform={`translate(${cx}, ${cy}) scale(${scale}) translate(${-cx}, ${-cy})`}
    >
      {node.shape === "diamond" ? (
        <polygon
          points={`${cx},${node.y} ${node.x + node.width},${cy} ${cx},${node.y + node.height} ${node.x},${cy}`}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeDasharray={isDisabled ? "6 6" : undefined}
        />
      ) : node.shape === "circle" ? (
        <ellipse
          cx={cx}
          cy={cy}
          rx={node.width / 2}
          ry={node.height / 2}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeDasharray={isDisabled ? "6 6" : undefined}
        />
      ) : (
        <rect
          x={node.x}
          y={node.y}
          width={node.width}
          height={node.height}
          rx={node.shape === "pill" ? node.height / 2 : 16}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeDasharray={isDisabled ? "6 6" : undefined}
        />
      )}

      {isActive && node.shape !== "diamond" && (
        <rect
          x={node.x - 3}
          y={node.y - 3}
          width={node.width + 6}
          height={node.height + 6}
          rx={node.shape === "pill" ? (node.height + 6) / 2 : 19}
          fill="none"
          stroke={accentColor}
          strokeOpacity={0.28}
          strokeWidth={4}
        />
      )}

      <foreignObject
        x={node.x + 8}
        y={node.y + 6}
        width={node.width - 16}
        height={node.height - 12}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            textAlign: "center",
            fontFamily: theme.typography.sans,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 10,
            }}
          >
            {IconComp && (
              <IconComp
                size={24}
                color={isDisabled ? theme.colors.disabledText : accentColor}
              />
            )}
            <span
              style={{
                fontSize: 22,
                fontWeight: 700,
                color: textColor,
                textDecoration: isDisabled ? "line-through" : "none",
              }}
            >
              {node.label}
            </span>
          </div>
          {node.sublabel && (
            <span style={{ fontSize: 15, color: theme.colors.textMuted }}>
              {node.sublabel}
            </span>
          )}
          {isDisabled && (
            <span
              style={{
                fontSize: 11,
                fontFamily: theme.typography.mono,
                fontWeight: 700,
                letterSpacing: 1,
                color: theme.colors.danger,
                backgroundColor: `${theme.colors.danger}22`,
                padding: "2px 8px",
                borderRadius: 999,
              }}
            >
              OFFLINE
            </span>
          )}
        </div>
      </foreignObject>
    </g>
  );
};
