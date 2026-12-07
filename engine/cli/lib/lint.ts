import fs from "node:fs";
import { parse as parseYaml } from "yaml";
import type { DirectorConfig } from "../../src/schema/director";
import type { BuildProps } from "../../src/schema/build";
import { isWidgetName, widgetRegistry } from "../../src/widgets/registry";
import { RULES_PATH } from "./paths";

export interface LintIssue {
  severity: "error" | "warning";
  rule: string;
  beatId?: string;
  widgetId?: string;
  message: string;
}

interface EditorialRules {
  density: {
    maxConcurrentStage: number;
    maxConcurrentOverlays: number;
    minGapBetweenOverlays: number;
  };
  pacing: {
    minBeat: number;
    minHoldPerWord: number;
    maxBulletsPerSlide: number;
    maxWordsPerBullet: number;
  };
  jumpCuts: {
    bridgeWindowSec: number;
    requireBridgeAtCut: boolean;
  };
}

const DEFAULT_RULES: EditorialRules = {
  density: {
    maxConcurrentStage: 1,
    maxConcurrentOverlays: 1,
    minGapBetweenOverlays: 6,
  },
  pacing: {
    minBeat: 3.5,
    minHoldPerWord: 0.25,
    maxBulletsPerSlide: 5,
    maxWordsPerBullet: 12,
  },
  jumpCuts: {
    bridgeWindowSec: 0.35,
    requireBridgeAtCut: true,
  },
};

export function loadEditorialRules(): EditorialRules {
  if (!fs.existsSync(RULES_PATH)) return DEFAULT_RULES;
  const raw = parseYaml(fs.readFileSync(RULES_PATH, "utf-8")) as Partial<EditorialRules>;
  return {
    density: { ...DEFAULT_RULES.density, ...(raw?.density ?? {}) },
    pacing: { ...DEFAULT_RULES.pacing, ...(raw?.pacing ?? {}) },
    jumpCuts: { ...DEFAULT_RULES.jumpCuts, ...(raw?.jumpCuts ?? {}) },
  };
}

function countVisibleWords(widget: string, props: Record<string, unknown>): number {
  const texts: string[] = [];
  if (typeof props.title === "string") texts.push(props.title);
  if (typeof props.subtitle === "string") texts.push(props.subtitle);
  if (typeof props.heading === "string") texts.push(props.heading);
  if (typeof props.text === "string") texts.push(props.text);
  if (widget === "bulletSlide" && Array.isArray(props.items)) {
    for (const item of props.items as Array<{ title?: string; detail?: string }>) {
      if (item.title) texts.push(item.title);
      if (item.detail) texts.push(item.detail);
    }
  }
  return texts
    .join(" ")
    .split(/\s+/)
    .filter(Boolean).length;
}

export function lintDirector(
  director: DirectorConfig,
  build: BuildProps,
  rules: EditorialRules = loadEditorialRules(),
): LintIssue[] {
  const issues: LintIssue[] = [];
  const fps = build.fps;

  let lastOverlayEndSec = -Infinity;

  for (let bIdx = 0; bIdx < build.beats.length; bIdx++) {
    const rBeat = build.beats[bIdx];
    const dBeat = director.beats[bIdx];
    const beatDurSec = rBeat.durationInFrames / fps;

    if (beatDurSec < rules.pacing.minBeat) {
      issues.push({
        severity: "warning",
        rule: "pacing.minBeat",
        beatId: rBeat.id,
        message: `Beat "${rBeat.id}" is ${beatDurSec.toFixed(1)}s (< ${rules.pacing.minBeat}s minimum).`,
      });
    }

    const stageRanges: Array<{ id: string; start: number; end: number }> = [];
    const overlayRanges: Array<{ id: string; start: number; end: number }> = [];

    for (let wIdx = 0; wIdx < rBeat.widgets.length; wIdx++) {
      const rw = rBeat.widgets[wIdx];
      const dw = dBeat.widgets[wIdx];

      if (dw?.needsReview) {
        issues.push({
          severity: "warning",
          rule: "content.needsReview",
          beatId: rBeat.id,
          widgetId: rw.id,
          message: `Widget "${rw.id}" is flagged \`needsReview: true\` (verify exact command/content before final render).`,
        });
      }

      if (isWidgetName(rw.widget)) {
        const def = widgetRegistry[rw.widget];
        if (!def.scenes.includes(rBeat.scene as never)) {
          issues.push({
            severity: "error",
            rule: "compat.scene",
            beatId: rBeat.id,
            widgetId: rw.id,
            message: `Widget "${rw.widget}" is not compatible with "${rBeat.scene}" (allowed: ${def.scenes.join(", ")}).`,
          });
        }
      }

      const absStartSec = (rBeat.from + rw.from) / fps;
      const durSec = rw.durationInFrames / fps;
      const absEndSec = absStartSec + durSec;

      if (rw.slot === "stage") {
        stageRanges.push({ id: rw.id, start: absStartSec, end: absEndSec });
      } else {
        overlayRanges.push({ id: rw.id, start: absStartSec, end: absEndSec });
        if (absStartSec - lastOverlayEndSec < rules.density.minGapBetweenOverlays) {
          issues.push({
            severity: "warning",
            rule: "density.minGapBetweenOverlays",
            beatId: rBeat.id,
            widgetId: rw.id,
            message: `Overlay "${rw.id}" starts ${(absStartSec - lastOverlayEndSec).toFixed(1)}s after previous overlay (< ${rules.density.minGapBetweenOverlays}s gap).`,
          });
        }
        lastOverlayEndSec = Math.max(lastOverlayEndSec, absEndSec);
      }

      const words = countVisibleWords(rw.widget, rw.props);
      const minReadSec = words * rules.pacing.minHoldPerWord;
      if (words > 0 && durSec < minReadSec) {
        issues.push({
          severity: "warning",
          rule: "pacing.minHoldPerWord",
          beatId: rBeat.id,
          widgetId: rw.id,
          message: `Widget "${rw.id}" has ${words} words but holds ${durSec.toFixed(1)}s (recommended >= ${minReadSec.toFixed(1)}s).`,
        });
      }

      if (rw.widget === "bulletSlide" && Array.isArray(rw.props.items)) {
        const items = rw.props.items as Array<{ title?: string }>;
        if (items.length > rules.pacing.maxBulletsPerSlide) {
          issues.push({
            severity: "warning",
            rule: "pacing.maxBulletsPerSlide",
            beatId: rBeat.id,
            widgetId: rw.id,
            message: `BulletSlide "${rw.id}" has ${items.length} items (max ${rules.pacing.maxBulletsPerSlide}).`,
          });
        }
      }

      if (rw.widget === "animationClip") {
        const resolved = rw.props.resolved as { clipExists?: boolean } | undefined;
        if (!resolved?.clipExists || rw.props.status === "pending") {
          issues.push({
            severity: "warning",
            rule: "media.animationClipPending",
            beatId: rBeat.id,
            widgetId: rw.id,
            message: `AnimationClip "${rw.id}" is pending (${String(rw.props.clip)}). See build/briefs/${rw.id}.md.`,
          });
        }
      }
    }

    const checkOverlap = (
      ranges: Array<{ id: string; start: number; end: number }>,
      rule: string,
      maxConcurrent: number,
    ) => {
      if (maxConcurrent > 1 || ranges.length < 2) return;
      const sorted = [...ranges].sort((a, b) => a.start - b.start);
      for (let i = 1; i < sorted.length; i++) {
        if (sorted[i].start < sorted[i - 1].end - 0.05) {
          issues.push({
            severity: "error",
            rule,
            beatId: rBeat.id,
            widgetId: sorted[i].id,
            message: `Widgets "${sorted[i - 1].id}" and "${sorted[i].id}" overlap in the same slot.`,
          });
        }
      }
    };

    checkOverlap(stageRanges, "density.maxConcurrentStage", rules.density.maxConcurrentStage);
    checkOverlap(overlayRanges, "density.maxConcurrentOverlays", rules.density.maxConcurrentOverlays);
  }

  // Check jump-cut bridging: warn if a cut boundary lands inside scene_1 with no beat transition nearby
  if (rules.jumpCuts.requireBridgeAtCut && build.cutBoundariesFrames.length > 0) {
    const winFrames = Math.round(rules.jumpCuts.bridgeWindowSec * fps);
    for (const cutFrame of build.cutBoundariesFrames) {
      const hasBeatBoundary = build.beats.some(
        (b) => Math.abs(b.from - cutFrame) <= winFrames,
      );
      if (!hasBeatBoundary) {
        const beatAtCut = build.beats.find(
          (b) => cutFrame >= b.from && cutFrame < b.from + b.durationInFrames,
        );
        if (beatAtCut?.scene === "scene_1") {
          issues.push({
            severity: "warning",
            rule: "jumpCuts.unbridged",
            beatId: beatAtCut.id,
            message: `Jump cut at ${(cutFrame / fps).toFixed(2)}s lands inside scene_1 ("${beatAtCut.id}") without a scene switch or beat punch-in.`,
          });
        }
      }
    }
  }

  return issues;
}
