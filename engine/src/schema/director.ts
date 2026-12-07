import { z } from "zod";
import { AnchorSchema } from "./anchor";

export const SceneNameSchema = z.enum(["scene_1", "scene_2", "scene_3"]);
export type SceneName = z.infer<typeof SceneNameSchema>;

export const CropRectSchema = z.object({
  x: z.number().int().nonnegative(),
  y: z.number().int().nonnegative(),
  w: z.number().int().positive(),
  h: z.number().int().positive(),
});

export const CaptureSchema = z.object({
  mode: z.enum(["dual_canvas", "separate_tracks"]).default("dual_canvas"),
  file: z.string().min(1).optional(),
  cameraSide: z.enum(["left", "right"]).default("left"),
  cameraCrop: CropRectSchema.optional(),
  screenCrop: CropRectSchema.optional(),
  camera: z.string().min(1).optional(),
  screen: z.string().min(1).optional(),
  screenOffsetMs: z.number().default(0),
  normalizeAudio: z.boolean().default(true),
  fps: z.number().int().positive().default(30),
});

export const KeepSegmentSchema = z
  .object({
    start: z.number().nonnegative(),
    end: z.number().positive(),
    speed: z.number().min(0.5).max(4.0).default(1.0),
    reason: z.string().optional(),
  })
  .refine((s) => s.end > s.start, {
    message: "keep_segment `end` must be greater than `start`.",
  });

export const CleanupSchema = z.object({
  padBeforeMs: z.number().nonnegative().default(60),
  padAfterMs: z.number().nonnegative().default(80),
  crossfadeMs: z.number().nonnegative().default(25),
  minSilenceMs: z.number().positive().default(600),
  screenSpeedOnActiveSilence: z.number().min(1.0).max(4.0).default(2.0),
  keep_segments: z.array(KeepSegmentSchema).default([]),
});

export const ScreenStyleSchema = z.object({
  backdrop: z.enum(["gradient", "solid", "mesh"]).default("gradient"),
  radius: z.number().nonnegative().default(20),
  padding: z.number().nonnegative().default(44),
});

export const ZoomKeyframeSchema = z.object({
  at: AnchorSchema,
  hold: z.number().positive().default(4.0),
  target: z.tuple([z.number().min(0).max(1), z.number().min(0).max(1)]).default([0.5, 0.5]),
  scale: z.number().min(1.0).max(3.0).default(1.5),
});

export const DirectorWidgetSchema = z
  .object({
    id: z.string().min(1).optional(),
    widget: z.string().min(1),
    at: AnchorSchema,
    hold: z.number().positive().optional(),
    until: AnchorSchema.optional(),
    props: z.record(z.string(), z.unknown()),
    source: z.enum(["llm", "human"]).default("llm"),
    rationale: z.string().optional(),
    locked: z.boolean().default(false),
    needsReview: z.boolean().default(false),
  })
  .refine((v) => v.hold !== undefined || v.until !== undefined, {
    message: "Widget must specify either `hold` (seconds) or `until` (anchor).",
  });

export const DirectorBeatSchema = z.object({
  id: z.string().min(1),
  at: AnchorSchema,
  scene: SceneNameSchema,
  cameraPunch: z.number().min(1.0).max(1.25).default(1.0),
  screenStyle: ScreenStyleSchema.optional(),
  zoom: z.array(ZoomKeyframeSchema).default([]),
  widgets: z.array(DirectorWidgetSchema).default([]),
});

export const WishlistItemSchema = z.object({
  want: z.string().min(1),
  reason: z.string().min(1),
});

export const DirectorSchema = z.object({
  version: z.literal(2).default(2),
  meta: z.object({
    title: z.string().min(1),
    slug: z.string().min(1),
    accent: z
      .string()
      .refine(
        (v) =>
          /^#[0-9a-fA-F]{6}$/.test(v) ||
          ["antigravity", "blue", "claude", "orange", "purple", "emerald"].includes(
            v.toLowerCase(),
          ),
        "Accent must be a preset name (antigravity, blue, claude, orange, purple, emerald) or a 6-digit hex color.",
      )
      .optional(),
  }),
  capture: CaptureSchema,
  cleanup: CleanupSchema.default({
    padBeforeMs: 60,
    padAfterMs: 80,
    crossfadeMs: 25,
    minSilenceMs: 600,
    screenSpeedOnActiveSilence: 2.0,
    keep_segments: [],
  }),
  content: z
    .object({
      script: z.string().optional(),
      assets: z.string().optional(),
    })
    .default({}),
  captions: z
    .object({
      enabled: z.boolean().default(false),
      style: z.enum(["pill", "minimal"]).default("pill"),
    })
    .default({ enabled: false, style: "pill" }),
  beats: z.array(DirectorBeatSchema).min(1),
  wishlist: z.array(WishlistItemSchema).default([]),
});

export type KeepSegment = z.infer<typeof KeepSegmentSchema>;
export type ScreenStyle = z.infer<typeof ScreenStyleSchema>;
export type ZoomKeyframe = z.infer<typeof ZoomKeyframeSchema>;
export type DirectorWidget = z.infer<typeof DirectorWidgetSchema>;
export type DirectorBeat = z.infer<typeof DirectorBeatSchema>;
export type DirectorConfig = z.infer<typeof DirectorSchema>;
