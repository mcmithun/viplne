import { z } from "zod";
import { AnchorSchema } from "../../schema/anchor";

export const BulletItemSchema = z.object({
  title: z.string().min(1).max(70),
  detail: z.string().max(110).optional(),
  at: AnchorSchema.optional(),
  highlightFromFrame: z.number().int().nonnegative().optional(),
});

export const BulletSlideSchema = z.object({
  eyebrow: z.string().max(40).optional(),
  heading: z.string().min(1).max(80),
  items: z.array(BulletItemSchema).min(1).max(5),
});

export type BulletSlideProps = z.infer<typeof BulletSlideSchema>;
