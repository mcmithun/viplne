import { z } from "zod";

export const RawTimeAnchorSchema = z.object({
  t: z.number().nonnegative(),
});

export const PhraseAnchorSchema = z
  .object({
    seg: z.number().int().nonnegative().optional(),
    phrase: z.string().min(1).optional(),
    occurrence: z.number().int().positive().optional(),
    edge: z.enum(["start", "end"]).default("start"),
    offset: z.number().default(0),
  })
  .refine((val) => val.seg !== undefined || val.phrase !== undefined, {
    message: "Anchor must specify at least `seg`, `phrase`, or `t`.",
  });

export const AnchorSchema = z.union([RawTimeAnchorSchema, PhraseAnchorSchema]);

export type RawTimeAnchor = z.infer<typeof RawTimeAnchorSchema>;
export type PhraseAnchor = z.infer<typeof PhraseAnchorSchema>;
export type Anchor = z.infer<typeof AnchorSchema>;
