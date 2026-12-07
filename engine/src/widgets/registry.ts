import type React from "react";
import type { z } from "zod";
import type { SceneName } from "../schema/director";
import { ChapterCard } from "./chapterCard/ChapterCard";
import { ChapterCardSchema, TitleCardSchema } from "./chapterCard/schema";
import { BulletSlide } from "./bulletSlide/BulletSlide";
import { BulletSlideSchema } from "./bulletSlide/schema";
import { DataFlow } from "./dataFlow/DataFlow";
import { DataFlowSchema } from "./dataFlow/schema";
import { Callout } from "./callout/Callout";
import { CalloutSchema } from "./callout/schema";
import { TerminalPanel } from "./terminalPanel/TerminalPanel";
import { TerminalPanelSchema } from "./terminalPanel/schema";
import { AnimationClip } from "./animationClip/AnimationClip";
import { AnimationClipSchema } from "./animationClip/schema";

export interface WidgetDef<TSchema extends z.ZodType = z.ZodType> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  component: React.FC<any>;
  schema: TSchema;
  slot: "stage" | "overlay";
  scenes: readonly SceneName[];
  catalogPath: string;
}

export const widgetRegistry = {
  titleCard: {
    component: ChapterCard,
    schema: TitleCardSchema,
    slot: "stage",
    scenes: ["scene_1", "scene_3"],
    catalogPath: "src/widgets/chapterCard/catalog.md",
  },
  chapterCard: {
    component: ChapterCard,
    schema: ChapterCardSchema,
    slot: "stage",
    scenes: ["scene_1", "scene_3"],
    catalogPath: "src/widgets/chapterCard/catalog.md",
  },
  bulletSlide: {
    component: BulletSlide,
    schema: BulletSlideSchema,
    slot: "stage",
    scenes: ["scene_1", "scene_3"],
    catalogPath: "src/widgets/bulletSlide/catalog.md",
  },
  dataFlow: {
    component: DataFlow,
    schema: DataFlowSchema,
    slot: "stage",
    scenes: ["scene_1", "scene_3"],
    catalogPath: "src/widgets/dataFlow/catalog.md",
  },
  callout: {
    component: Callout,
    schema: CalloutSchema,
    slot: "overlay",
    scenes: ["scene_1", "scene_2", "scene_3"],
    catalogPath: "src/widgets/callout/catalog.md",
  },
  terminalPanel: {
    component: TerminalPanel,
    schema: TerminalPanelSchema,
    slot: "stage",
    scenes: ["scene_1", "scene_3"],
    catalogPath: "src/widgets/terminalPanel/catalog.md",
  },
  animationClip: {
    component: AnimationClip,
    schema: AnimationClipSchema,
    slot: "stage",
    scenes: ["scene_1", "scene_3"],
    catalogPath: "src/widgets/animationClip/catalog.md",
  },
} as const satisfies Record<string, WidgetDef>;

export type WidgetName = keyof typeof widgetRegistry;

export function isWidgetName(name: string): name is WidgetName {
  return name in widgetRegistry;
}
