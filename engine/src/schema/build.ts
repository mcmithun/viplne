import { z } from "zod";
import { SceneNameSchema, ScreenStyleSchema } from "./director";

export const CaptionTokenSchema = z.object({
  text: z.string(),
  fromMs: z.number(),
  toMs: z.number(),
});

export const CaptionPageSchema = z.object({
  text: z.string(),
  startMs: z.number(),
  durationMs: z.number(),
  tokens: z.array(CaptionTokenSchema),
});

export const ResolvedZoomSchema = z.object({
  fromFrame: z.number().int().nonnegative(),
  durationInFrames: z.number().int().positive(),
  targetX: z.number().min(0).max(1),
  targetY: z.number().min(0).max(1),
  scale: z.number().min(1.0).max(3.0),
});

export const ResolvedWidgetSchema = z.object({
  id: z.string(),
  widget: z.string(),
  slot: z.enum(["stage", "overlay"]),
  from: z.number().int().nonnegative(),
  durationInFrames: z.number().int().positive(),
  props: z.record(z.string(), z.unknown()),
});

export const ResolvedBeatSchema = z.object({
  id: z.string(),
  from: z.number().int().nonnegative(),
  durationInFrames: z.number().int().positive(),
  scene: SceneNameSchema,
  cameraPunch: z.number().default(1.0),
  screenStyle: ScreenStyleSchema.default({
    backdrop: "gradient",
    radius: 20,
    padding: 44,
  }),
  zooms: z.array(ResolvedZoomSchema).default([]),
  widgets: z.array(ResolvedWidgetSchema),
});

export const BuildPropsSchema = z.object({
  fps: z.number().int().positive().default(30),
  width: z.number().int().positive().default(1920),
  height: z.number().int().positive().default(1080),
  durationInFrames: z.number().int().positive(),
  theme: z.object({
    accent: z.string(),
  }),
  tracks: z.object({
    cameraSrc: z.string(),
    screenSrc: z.string(),
  }),
  cutBoundariesFrames: z.array(z.number().int().nonnegative()).default([]),
  captions: z.object({
    enabled: z.boolean(),
    style: z.enum(["pill", "minimal"]).default("pill"),
    pages: z.array(CaptionPageSchema),
  }),
  beats: z.array(ResolvedBeatSchema),
});

export type CaptionPage = z.infer<typeof CaptionPageSchema>;
export type ResolvedZoom = z.infer<typeof ResolvedZoomSchema>;
export type ResolvedWidget = z.infer<typeof ResolvedWidgetSchema>;
export type ResolvedBeat = z.infer<typeof ResolvedBeatSchema>;
export type BuildProps = z.infer<typeof BuildPropsSchema>;
