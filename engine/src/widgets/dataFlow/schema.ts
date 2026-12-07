import { z } from "zod";
import { AnchorSchema } from "../../schema/anchor";

export const GraphEntityStateSchema = z.enum([
  "hidden",
  "active",
  "idle",
  "disabled",
]);
export type GraphEntityState = z.infer<typeof GraphEntityStateSchema>;

export const GraphNodeIconSchema = z.enum([
  "server",
  "cpu",
  "brain",
  "user",
  "wrench",
  "database",
  "globe",
  "terminal",
  "sparkles",
  "layers",
  "box",
]);
export type GraphNodeIcon = z.infer<typeof GraphNodeIconSchema>;

export const GraphNodeSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1).max(40),
  sublabel: z.string().max(48).optional(),
  icon: GraphNodeIconSchema.optional(),
  shape: z.enum(["rect", "pill", "diamond", "circle"]).default("rect"),
  accent: z
    .enum(["accent", "secondary", "success", "warning", "danger"])
    .optional(),
  x: z.number().optional(),
  y: z.number().optional(),
  width: z.number().positive().optional(),
  height: z.number().positive().optional(),
});

export const GraphEdgeSchema = z.object({
  id: z.string().min(1).optional(),
  from: z.string().min(1),
  to: z.string().min(1),
  label: z.string().max(32).optional(),
  dashed: z.boolean().default(false),
});

export const GraphStepAuthorSchema = z.object({
  at: AnchorSchema,
  reveal: z.array(z.string()).optional(),
  states: z.record(z.string(), GraphEntityStateSchema).optional(),
});

export const ResolvedGraphNodeSchema = z.object({
  id: z.string(),
  label: z.string(),
  sublabel: z.string().optional(),
  icon: GraphNodeIconSchema.optional(),
  shape: z.enum(["rect", "pill", "diamond", "circle"]),
  accent: z
    .enum(["accent", "secondary", "success", "warning", "danger"])
    .optional(),
  x: z.number(),
  y: z.number(),
  width: z.number(),
  height: z.number(),
});

export const ResolvedGraphEdgeSchema = z.object({
  id: z.string(),
  from: z.string(),
  to: z.string(),
  label: z.string().optional(),
  dashed: z.boolean(),
  points: z.array(z.object({ x: z.number(), y: z.number() })),
});

export const ResolvedGraphStepSchema = z.object({
  fromFrame: z.number().int().nonnegative(),
  states: z.record(z.string(), GraphEntityStateSchema),
});

export const DataFlowSchema = z.object({
  title: z.string().max(80).optional(),
  subtitle: z.string().max(120).optional(),
  direction: z.enum(["LR", "TB"]).default("LR"),
  pulse: z.boolean().default(true),
  nodes: z.array(GraphNodeSchema).min(1),
  edges: z.array(GraphEdgeSchema).default([]),
  steps: z.array(GraphStepAuthorSchema).default([]),
  resolved: z
    .object({
      width: z.number(),
      height: z.number(),
      nodes: z.array(ResolvedGraphNodeSchema),
      edges: z.array(ResolvedGraphEdgeSchema),
      steps: z.array(ResolvedGraphStepSchema),
    })
    .optional(),
});

export type DataFlowProps = z.infer<typeof DataFlowSchema>;
export type ResolvedGraphNode = z.infer<typeof ResolvedGraphNodeSchema>;
export type ResolvedGraphEdge = z.infer<typeof ResolvedGraphEdgeSchema>;
export type ResolvedGraphStep = z.infer<typeof ResolvedGraphStepSchema>;
