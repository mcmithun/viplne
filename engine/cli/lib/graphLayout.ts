import ELK, { type ElkNode } from "elkjs";
import type {
  DataFlowProps,
  GraphEntityState,
  ResolvedGraphEdge,
  ResolvedGraphNode,
  ResolvedGraphStep,
} from "../../src/widgets/dataFlow/schema";
import type { WhisperTranscript } from "./whisper";
import { resolveAnchorSec } from "./anchors";

const elk = new ELK();

function estimateNodeSize(
  label: string,
  sublabel?: string,
  shape: "rect" | "pill" | "diamond" | "circle" = "rect",
): { width: number; height: number } {
  const longest = Math.max(label.length, sublabel?.length ?? 0);
  const baseW = Math.max(180, Math.min(320, longest * 13 + 76));
  if (shape === "diamond") {
    return { width: Math.max(baseW, 200), height: 120 };
  }
  if (shape === "circle") {
    const d = Math.max(130, Math.min(180, longest * 11 + 56));
    return { width: d, height: d };
  }
  return { width: baseW, height: sublabel ? 96 : 76 };
}

function edgeIdOf(edge: { id?: string; from: string; to: string }): string {
  return edge.id ?? `${edge.from}->${edge.to}`;
}

function connectNodesFallback(
  from: ResolvedGraphNode,
  to: ResolvedGraphNode,
  direction: "LR" | "TB",
): Array<{ x: number; y: number }> {
  if (direction === "TB") {
    return [
      { x: from.x + from.width / 2, y: from.y + from.height },
      { x: to.x + to.width / 2, y: to.y },
    ];
  }
  return [
    { x: from.x + from.width, y: from.y + from.height / 2 },
    { x: to.x, y: to.y + to.height / 2 },
  ];
}

export async function resolveDataFlowLayout(
  props: DataFlowProps,
  widgetStartSec: number,
  fps: number,
  transcript: WhisperTranscript,
  contextLabel: string,
): Promise<NonNullable<DataFlowProps["resolved"]>> {
  const allPinned = props.nodes.every(
    (n) => n.x !== undefined && n.y !== undefined,
  );

  const sizedNodes = props.nodes.map((n) => {
    const est = estimateNodeSize(n.label, n.sublabel, n.shape);
    return {
      ...n,
      width: n.width ?? est.width,
      height: n.height ?? est.height,
    };
  });

  let resolvedNodes: ResolvedGraphNode[] = [];
  let resolvedEdges: ResolvedGraphEdge[] = [];
  let graphWidth = 800;
  let graphHeight = 400;

  if (!allPinned) {
    try {
      const elkGraph: ElkNode = {
        id: "root",
        layoutOptions: {
          "elk.algorithm": "layered",
          "elk.direction": props.direction === "TB" ? "DOWN" : "RIGHT",
          "elk.spacing.nodeNode": "64",
          "elk.layered.spacing.nodeNodeBetweenLayers": "120",
          "elk.edgeRouting": "ORTHOGONAL",
        },
        children: sizedNodes.map((n) => ({
          id: n.id,
          width: n.width,
          height: n.height,
        })),
        edges: props.edges.map((e) => ({
          id: edgeIdOf(e),
          sources: [e.from],
          targets: [e.to],
        })),
      };

      const laidOut = await elk.layout(elkGraph);

      resolvedNodes = sizedNodes.map((n) => {
        const child = laidOut.children?.find((c) => c.id === n.id);
        return {
          id: n.id,
          label: n.label,
          sublabel: n.sublabel,
          icon: n.icon,
          shape: n.shape,
          accent: n.accent,
          x: n.x ?? child?.x ?? 0,
          y: n.y ?? child?.y ?? 0,
          width: n.width,
          height: n.height,
        };
      });

      const nodeMap = new Map(resolvedNodes.map((n) => [n.id, n]));

      resolvedEdges = props.edges.map((e) => {
        const id = edgeIdOf(e);
        const laidEdge = laidOut.edges?.find((le) => le.id === id);
        const fromNode = nodeMap.get(e.from);
        const toNode = nodeMap.get(e.to);

        const endpointPinned =
          props.nodes.find((n) => n.id === e.from)?.x !== undefined ||
          props.nodes.find((n) => n.id === e.to)?.x !== undefined;

        let points: Array<{ x: number; y: number }> = [];
        if (!endpointPinned && laidEdge?.sections && laidEdge.sections.length > 0) {
          const sec = laidEdge.sections[0];
          points = [sec.startPoint, ...(sec.bendPoints ?? []), sec.endPoint];
        } else if (fromNode && toNode) {
          points = connectNodesFallback(fromNode, toNode, props.direction);
        }

        return {
          id,
          from: e.from,
          to: e.to,
          label: e.label,
          dashed: e.dashed,
          points,
        };
      });

      graphWidth = Math.max(
        laidOut.width ?? 600,
        ...resolvedNodes.map((n) => n.x + n.width),
      );
      graphHeight = Math.max(
        laidOut.height ?? 300,
        ...resolvedNodes.map((n) => n.y + n.height),
      );
    } catch {
      resolvedNodes = [];
    }
  }

  if (resolvedNodes.length === 0) {
    resolvedNodes = sizedNodes.map((n, idx) => ({
      id: n.id,
      label: n.label,
      sublabel: n.sublabel,
      icon: n.icon,
      shape: n.shape,
      accent: n.accent,
      x: n.x ?? (props.direction === "LR" ? idx * 300 : 120),
      y: n.y ?? (props.direction === "TB" ? idx * 160 : 100),
      width: n.width,
      height: n.height,
    }));

    const nodeMap = new Map(resolvedNodes.map((n) => [n.id, n]));
    resolvedEdges = props.edges.map((e) => {
      const fromNode = nodeMap.get(e.from);
      const toNode = nodeMap.get(e.to);
      return {
        id: edgeIdOf(e),
        from: e.from,
        to: e.to,
        label: e.label,
        dashed: e.dashed,
        points:
          fromNode && toNode
            ? connectNodesFallback(fromNode, toNode, props.direction)
            : [],
      };
    });

    graphWidth = Math.max(400, ...resolvedNodes.map((n) => n.x + n.width));
    graphHeight = Math.max(240, ...resolvedNodes.map((n) => n.y + n.height));
  }

  const resolvedSteps: ResolvedGraphStep[] = props.steps.map((step, idx) => {
    const absSec = resolveAnchorSec(
      step.at,
      transcript,
      `${contextLabel}.steps[${idx}]`,
    );
    const relFrames = Math.max(0, Math.round((absSec - widgetStartSec) * fps));
    const states: Record<string, GraphEntityState> = {};

    if (step.reveal) {
      for (const id of step.reveal) {
        states[id] = "active";
      }
    }
    if (step.states) {
      for (const [id, st] of Object.entries(step.states)) {
        states[id] = st;
      }
    }
    return { fromFrame: relFrames, states };
  });

  resolvedSteps.sort((a, b) => a.fromFrame - b.fromFrame);

  return {
    width: Math.ceil(graphWidth),
    height: Math.ceil(graphHeight),
    nodes: resolvedNodes,
    edges: resolvedEdges,
    steps: resolvedSteps,
  };
}
