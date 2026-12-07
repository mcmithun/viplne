import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { widgetRegistry } from "../../src/widgets/registry";
import { ENGINE_DIR } from "./paths";

export function generateWidgetCatalogMarkdown(): string {
  const sections: string[] = [];

  for (const [name, def] of Object.entries(widgetRegistry)) {
    const catFile = path.join(ENGINE_DIR, def.catalogPath);
    const notes = fs.existsSync(catFile)
      ? fs.readFileSync(catFile, "utf-8").trim()
      : "";
    const jsonSchema = z.toJSONSchema(def.schema);

    sections.push(
      [
        `### \`${name}\``,
        `- **Slot:** \`${def.slot}\``,
        `- **Allowed scenes:** ${def.scenes.map((s) => `\`${s}\``).join(", ")}`,
        notes ? `\n${notes}` : "",
        "\n**Props JSON Schema:**\n```json\n" +
          JSON.stringify(jsonSchema, null, 2) +
          "\n```",
      ]
        .filter(Boolean)
        .join("\n"),
    );
  }

  return sections.join("\n\n---\n\n");
}
