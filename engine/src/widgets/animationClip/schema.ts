import { z } from "zod";
import { AnchorSchema } from "../../schema/anchor";

export const AnimationCueAuthorSchema = z.object({
  id: z.string().min(1),
  at: AnchorSchema,
  note: z.string().optional(),
});

export const AnimationClipSchema = z.object({
  clip: z.string().min(1),
  status: z.enum(["pending", "ready"]).default("pending"),
  engine: z.enum(["hyperframes", "custom"]).default("hyperframes"),
  brief: z.string().min(1),
  cues: z.array(AnimationCueAuthorSchema).default([]),
  resolved: z
    .object({
      clipExists: z.boolean(),
      durationSec: z.number(),
      cues: z.array(
        z.object({
          id: z.string(),
          atSec: z.number(),
          note: z.string().optional(),
        }),
      ),
    })
    .optional(),
});

export type AnimationClipProps = z.infer<typeof AnimationClipSchema>;
