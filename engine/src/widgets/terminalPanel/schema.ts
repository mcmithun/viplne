import { z } from "zod";

export const TerminalCommandSchema = z.object({
  command: z.string().min(1).max(260),
  output: z.array(z.string().max(180)).max(8).default([]),
});

export const TerminalPanelSchema = z.object({
  title: z.string().max(60).default("zsh — terminal"),
  eyebrow: z.string().max(40).optional(),
  heading: z.string().max(80).optional(),
  prompt: z.string().max(24).default("$"),
  charsPerSec: z.number().min(10).max(80).default(32),
  commands: z.array(TerminalCommandSchema).min(1).max(3),
});

export type TerminalPanelProps = z.infer<typeof TerminalPanelSchema>;
