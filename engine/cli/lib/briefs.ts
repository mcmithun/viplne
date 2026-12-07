import fs from "node:fs";
import path from "node:path";
import { createTheme } from "../../src/theme/theme";
import { SCENES } from "../../src/layouts/scenes";
import type { SceneName } from "../../src/schema/director";

export interface ExportedBrief {
  widgetId: string;
  clipPath: string;
  engine: string;
  durationSec: number;
  scene: SceneName;
  accent?: string;
  brief: string;
  cues: Array<{ id: string; atSec: number; note?: string }>;
}

export function renderBriefMarkdown(item: ExportedBrief): string {
  const theme = createTheme(item.accent);
  const stage = SCENES[item.scene].stage;

  const cueLines =
    item.cues.length > 0
      ? item.cues
          .map(
            (c) =>
              `- \`${c.atSec.toFixed(2)}s\` — **${c.id}**${c.note ? `: ${c.note}` : ""}`,
          )
          .join("\n")
      : "- _(no explicit cues; pace evenly across duration)_";

  return `# Bespoke Animation Brief: \`${item.widgetId}\`

- **Target engine:** ${item.engine} (e.g. HyperFrames / \`animated-diagrams-skill\`)
- **Output MP4 path:** \`${item.clipPath}\`
- **Scene:** \`${item.scene}\` (${stage.width}x${stage.height} @ 30fps)
- **Exact duration:** ${item.durationSec.toFixed(2)}s

## Theme Tokens (match the Remotion episode)
- Background: \`${theme.colors.bg}\` / Surface: \`${theme.colors.surface}\`
- Primary Text: \`${theme.colors.text}\` / Muted: \`${theme.colors.textMuted}\`
- Accent: \`${theme.colors.accent}\` / Secondary: \`${theme.colors.secondary}\`
- Success: \`${theme.colors.success}\` / Danger: \`${theme.colors.danger}\`
- Disabled: \`${theme.colors.disabledBg}\` (text \`${theme.colors.disabledText}\`)
- Fonts: Inter (UI), JetBrains Mono (code/labels)

## Audio-Synced Cues (relative to clip start \`0.00s\`)
${cueLines}

## Storyboard Brief
${item.brief.trim()}

---
_Once rendered to \`${item.clipPath}\`, set \`status: ready\` in \`director.yaml\` and re-run \`vp compile\`._
`;
}

export function writeBriefFiles(
  briefsDir: string,
  briefs: ExportedBrief[],
): string[] {
  if (briefs.length === 0) return [];
  fs.mkdirSync(briefsDir, { recursive: true });
  const written: string[] = [];
  for (const b of briefs) {
    const outPath = path.join(briefsDir, `${b.widgetId}.md`);
    fs.writeFileSync(outPath, renderBriefMarkdown(b), "utf-8");
    written.push(outPath);
  }
  return written;
}
