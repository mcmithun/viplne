import { z } from "zod";

export const ChapterCardSchema = z.object({
  kicker: z.string().max(40).optional(),
  chapterNumber: z.number().int().positive().optional(),
  title: z.string().min(1).max(90),
  subtitle: z.string().max(140).optional(),
  variant: z.enum(["title", "chapter"]).default("chapter"),
});

export const TitleCardSchema = ChapterCardSchema.extend({
  variant: z.enum(["title", "chapter"]).default("title"),
});

export type ChapterCardProps = z.infer<typeof ChapterCardSchema>;
