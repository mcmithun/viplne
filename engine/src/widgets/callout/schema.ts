import { z } from "zod";

export const CalloutSchema = z
  .object({
    variant: z.enum(["text", "command"]).default("text"),
    label: z.string().max(48).optional(),
    text: z.string().max(140).optional(),
    command: z.string().max(240).optional(),
    position: z
      .enum(["topLeft", "topRight", "bottomLeft", "bottomRight", "bottomCenter"])
      .default("bottomCenter"),
  })
  .refine(
    (v) =>
      (v.variant === "command" && Boolean(v.command)) ||
      (v.variant === "text" && Boolean(v.text)),
    {
      message:
        "Callout requires `command` when variant is 'command', and `text` when variant is 'text'.",
    },
  );

export type CalloutProps = z.infer<typeof CalloutSchema>;
