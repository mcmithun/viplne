import React from "react";
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { useTheme } from "../theme/ThemeProvider";
import { secToFrames } from "../primitives/timing";
import type {
  DataFlowProps,
  GraphEntityState,
  ResolvedGraphStep,
} from "../widgets/dataFlow/schema";
import { GraphNodeView } from "./shapes";
import { GraphEdgeView } from "./edges";

function computeEntityTimeline(
  id: string,
  steps: ResolvedGraphStep[],
  frame: number,
): { state: GraphEntityState; sinceFrame: number } {
  if (steps.length === 0) {
    return { state: "active", sinceFrame: 0 };
  }
  let state: GraphEntityState = "hidden";
  let sinceFrame = 0;

  for (const step of steps) {
    if (frame < step.fromFrame) {
      break;
    }
    const next = step.states[id];
    if (next !== undefined && next !== state) {
      state = next;
      sinceFrame = step.fromFrame;
    }
  }
  return { state, sinceFrame };
}

export const GraphEngine: React.FC<{
  resolved: NonNullable<DataFlowProps["resolved"]>;
  pulse: boolean;
}> = ({ resolved, pulse }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = useTheme();
  const drawFrames = Math.max(1, secToFrames(theme.motion.edgeDrawSec, fps));
  const pulsePeriodFrames = Math.max(1, Math.round(fps * 1.4));
  const pulsePhase = (frame % pulsePeriodFrames) / pulsePeriodFrames;

  const pad = 48;
  const vbWidth = Math.max(400, resolved.width + pad * 2);
  const vbHeight = Math.max(240, resolved.height + pad * 2);

  return (
    <svg
      viewBox={`${-pad} ${-pad} ${vbWidth} ${vbHeight}`}
      style={{ width: "100%", height: "100%", overflow: "visible" }}
    >
      <defs>
        <marker
          id="vp-arrow-active"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 10 5 L 0 9 z" fill={theme.colors.accent} />
        </marker>
        <marker
          id="vp-arrow-idle"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 10 5 L 0 9 z" fill={theme.colors.borderStrong} />
        </marker>
        <marker
          id="vp-arrow-disabled"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 10 5 L 0 9 z" fill={theme.colors.disabledText} />
        </marker>
      </defs>

      {resolved.edges.map((edge) => {
        const { state, sinceFrame } = computeEntityTimeline(
          edge.id,
          resolved.steps,
          frame,
        );
        const drawProgress = interpolate(
          frame - sinceFrame,
          [0, drawFrames],
          [0, 1],
          {
            easing: Easing.out(Easing.cubic),
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          },
        );
        return (
          <GraphEdgeView
            key={edge.id}
            edge={edge}
            state={state}
            drawProgress={drawProgress}
            pulsePhase={pulsePhase}
            pulse={pulse}
            theme={theme}
          />
        );
      })}

      {resolved.nodes.map((node) => {
        const { state, sinceFrame } = computeEntityTimeline(
          node.id,
          resolved.steps,
          frame,
        );
        const enterProgress = spring({
          frame: Math.max(0, frame - sinceFrame),
          fps,
          config: theme.motion.enterSpring,
        });
        return (
          <GraphNodeView
            key={node.id}
            node={node}
            state={state}
            enterProgress={enterProgress}
            theme={theme}
          />
        );
      })}
    </svg>
  );
};
