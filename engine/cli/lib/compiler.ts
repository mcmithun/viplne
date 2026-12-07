import fs from "node:fs";
import path from "node:path";
import { parse as parseYaml } from "yaml";
import { DirectorSchema, type DirectorConfig } from "../../src/schema/director";
import {
  BuildPropsSchema,
  type BuildProps,
  type ResolvedBeat,
  type ResolvedWidget,
  type ResolvedZoom,
} from "../../src/schema/build";
import { isWidgetName, widgetRegistry } from "../../src/widgets/registry";
import type { DataFlowProps } from "../../src/widgets/dataFlow/schema";
import type { BulletSlideProps } from "../../src/widgets/bulletSlide/schema";
import type { AnimationClipProps } from "../../src/widgets/animationClip/schema";
import { resolveAccentColor } from "../../src/theme/theme";
import {
  getTranscriptDurationSec,
  loadWhisperTranscript,
  type WhisperTranscript,
} from "./whisper";
import { resolveAnchorSec } from "./anchors";
import { resolveDataFlowLayout } from "./graphLayout";
import { buildCaptionPages } from "./captions";
import type { ExportedBrief } from "./briefs";

export interface CompileResult {
  director: DirectorConfig;
  transcript: WhisperTranscript;
  build: BuildProps;
  briefs: ExportedBrief[];
  warnings: string[];
}

export function loadDirectorYaml(epDir: string): DirectorConfig {
  const yamlPath = path.join(epDir, "director.yaml");
  if (!fs.existsSync(yamlPath)) {
    throw new Error(`director.yaml not found at ${yamlPath}`);
  }
  const raw = parseYaml(fs.readFileSync(yamlPath, "utf-8"));
  const parsed = DirectorSchema.safeParse(raw);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((i) => `  - ${i.path.join(".")}: ${i.message}`)
      .join("\n");
    throw new Error(`Invalid director.yaml:\n${details}`);
  }
  return parsed.data;
}

export async function compileEpisodeDir(
  epDir: string,
  options?: { skipMediaFileCheck?: boolean },
): Promise<CompileResult> {
  const director = loadDirectorYaml(epDir);
  const fps = director.capture.fps ?? 30;
  const warnings: string[] = [];
  const briefs: ExportedBrief[] = [];

  const cleanTranscriptPath = path.join(epDir, "build/clean_transcript.json");
  const rawTranscriptPath = path.join(epDir, "build/raw_transcript.json");
  const transcriptPath = fs.existsSync(cleanTranscriptPath)
    ? cleanTranscriptPath
    : rawTranscriptPath;

  if (!fs.existsSync(transcriptPath)) {
    throw new Error(
      `Transcript not found (checked build/clean_transcript.json and build/raw_transcript.json). Run \`vp clean <slug>\` + \`vp cut <slug>\` first.`,
    );
  }
  const transcript = loadWhisperTranscript(transcriptPath);

  const cutBoundariesPath = path.join(epDir, "build/cut_boundaries.json");
  let cutBoundariesFrames: number[] = [];
  if (fs.existsSync(cutBoundariesPath)) {
    const rawCuts = JSON.parse(fs.readFileSync(cutBoundariesPath, "utf-8")) as number[];
    cutBoundariesFrames = rawCuts.map((s) => Math.round(s * fps));
  }

  const cameraRel = "build/clean_camera.mp4";
  const screenRel = "build/clean_screen.mp4";
  if (!options?.skipMediaFileCheck) {
    if (!fs.existsSync(path.join(epDir, cameraRel))) {
      warnings.push(`Clean camera track not found yet: ${cameraRel} (run \`vp cut\`).`);
    }
    if (!fs.existsSync(path.join(epDir, screenRel))) {
      warnings.push(`Clean screen track not found yet: ${screenRel} (run \`vp cut\`).`);
    }
  }

  const totalSec = Math.max(1, getTranscriptDurationSec(transcript));
  const totalFrames = Math.max(1, Math.ceil(totalSec * fps));

  const beatStarts = director.beats.map((b, idx) =>
    resolveAnchorSec(b.at, transcript, `beats[${idx}](${b.id}).at`),
  );

  for (let i = 1; i < beatStarts.length; i++) {
    if (beatStarts[i] < beatStarts[i - 1]) {
      throw new Error(
        `Beat "${director.beats[i].id}" starts at ${beatStarts[i].toFixed(2)}s, before previous beat "${director.beats[i - 1].id}" (${beatStarts[i - 1].toFixed(2)}s).`,
      );
    }
  }

  const resolvedBeats: ResolvedBeat[] = [];

  for (let i = 0; i < director.beats.length; i++) {
    const beat = director.beats[i];
    const startSec = beatStarts[i];
    const fromFrame = Math.round(startSec * fps);
    const nextFrame =
      i < director.beats.length - 1
        ? Math.round(beatStarts[i + 1] * fps)
        : totalFrames;
    const durationInFrames = Math.max(1, nextFrame - fromFrame);

    const resolvedZooms: ResolvedZoom[] = beat.zoom.map((z, zIdx) => {
      const zStartSec = resolveAnchorSec(
        z.at,
        transcript,
        `${beat.id}.zoom[${zIdx}].at`,
      );
      return {
        fromFrame: Math.max(0, Math.round((zStartSec - startSec) * fps)),
        durationInFrames: Math.max(1, Math.round(z.hold * fps)),
        targetX: z.target[0],
        targetY: z.target[1],
        scale: z.scale,
      };
    });

    const resolvedWidgets: ResolvedWidget[] = [];
    for (let wIdx = 0; wIdx < beat.widgets.length; wIdx++) {
      const w = beat.widgets[wIdx];
      const wId = w.id ?? `${beat.id}-w${wIdx + 1}-${w.widget}`;

      if (!isWidgetName(w.widget)) {
        throw new Error(
          `Beat "${beat.id}" uses unknown widget "${w.widget}". Available: ${Object.keys(widgetRegistry).join(", ")}.`,
        );
      }

      const def = widgetRegistry[w.widget];
      const parsedProps = def.schema.safeParse(w.props);
      if (!parsedProps.success) {
        const details = parsedProps.error.issues
          .map((iss) => `  - ${iss.path.join(".")}: ${iss.message}`)
          .join("\n");
        throw new Error(
          `Invalid props for widget "${wId}" (${w.widget}):\n${details}`,
        );
      }

      const wStartSec = resolveAnchorSec(w.at, transcript, `${wId}.at`);
      const wEndSec =
        w.until !== undefined
          ? resolveAnchorSec(w.until, transcript, `${wId}.until`)
          : wStartSec + (w.hold ?? 4);

      const relFromFrame = Math.max(0, Math.round((wStartSec - startSec) * fps));
      const wDurSec = Math.max(0.5, wEndSec - wStartSec);
      const wDurFrames = Math.max(
        1,
        Math.min(
          Math.round(wDurSec * fps),
          Math.max(1, durationInFrames - relFromFrame),
        ),
      );

      let finalProps = parsedProps.data as Record<string, unknown>;

      if (w.widget === "bulletSlide") {
        const bsProps = parsedProps.data as BulletSlideProps;
        const resolvedItems = bsProps.items.map((item, itemIdx) => {
          if (!item.at) return item;
          const cueSec = resolveAnchorSec(
            item.at,
            transcript,
            `${wId}.items[${itemIdx}].at`,
          );
          return {
            ...item,
            highlightFromFrame: Math.max(
              0,
              Math.round((cueSec - wStartSec) * fps),
            ),
          };
        });
        finalProps = { ...bsProps, items: resolvedItems };
      }

      if (w.widget === "dataFlow") {
        const dfProps = parsedProps.data as DataFlowProps;
        const resolved = await resolveDataFlowLayout(
          dfProps,
          wStartSec,
          fps,
          transcript,
          wId,
        );
        finalProps = { ...dfProps, resolved };
      }

      if (w.widget === "animationClip") {
        const acProps = parsedProps.data as AnimationClipProps;
        const clipExists = fs.existsSync(path.join(epDir, acProps.clip));
        const resolvedCues = acProps.cues.map((c, cIdx) => {
          const cueSec = resolveAnchorSec(
            c.at,
            transcript,
            `${wId}.cues[${cIdx}](${c.id})`,
          );
          return {
            id: c.id,
            atSec: Math.max(0, Number((cueSec - wStartSec).toFixed(2))),
            note: c.note,
          };
        });

        finalProps = {
          ...acProps,
          resolved: {
            clipExists,
            durationSec: Number(wDurSec.toFixed(2)),
            cues: resolvedCues,
          },
        };

        briefs.push({
          widgetId: wId,
          clipPath: acProps.clip,
          engine: acProps.engine,
          durationSec: wDurSec,
          scene: beat.scene,
          accent: director.meta.accent,
          brief: acProps.brief,
          cues: resolvedCues,
        });
      }

      resolvedWidgets.push({
        id: wId,
        widget: w.widget,
        slot: def.slot,
        from: relFromFrame,
        durationInFrames: wDurFrames,
        props: finalProps,
      });
    }

    resolvedBeats.push({
      id: beat.id,
      from: fromFrame,
      durationInFrames,
      scene: beat.scene,
      cameraPunch: beat.cameraPunch,
      screenStyle: beat.screenStyle ?? {
        backdrop: "gradient",
        radius: 20,
        padding: 44,
      },
      zooms: resolvedZooms,
      widgets: resolvedWidgets,
    });
  }

  const build = BuildPropsSchema.parse({
    fps,
    width: 1920,
    height: 1080,
    durationInFrames: totalFrames,
    theme: {
      accent: resolveAccentColor(director.meta.accent),
    },
    tracks: {
      cameraSrc: fs.existsSync(path.join(epDir, cameraRel)) ? cameraRel : "",
      screenSrc: fs.existsSync(path.join(epDir, screenRel)) ? screenRel : "",
    },
    cutBoundariesFrames,
    captions: {
      enabled: director.captions.enabled,
      style: director.captions.style,
      pages: director.captions.enabled ? buildCaptionPages(transcript) : [],
    },
    beats: resolvedBeats,
  });

  return { director, transcript, build, briefs, warnings };
}
