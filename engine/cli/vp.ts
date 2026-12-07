#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { Command } from "commander";
import chokidar from "chokidar";
import { stringify as stringifyYaml } from "yaml";
import { ENGINE_DIR, RULES_PATH, episodeDir } from "./lib/paths";
import {
  formatCompactTranscript,
  getTranscriptDurationSec,
  loadWhisperTranscript,
} from "./lib/whisper";
import {
  detectScreenFreezeSpans,
  proposeKeepSegments,
} from "./lib/screenAwareClean";
import { remapTranscriptToClean, runLockstepCut } from "./lib/lockstepCut";
import { compileEpisodeDir, loadDirectorYaml } from "./lib/compiler";
import { lintDirector } from "./lib/lint";
import { generateWidgetCatalogMarkdown } from "./lib/catalog";
import { writeBriefFiles } from "./lib/briefs";

const program = new Command();
program
  .name("vp")
  .description("Synced Dual-Track Technical Video Pipeline CLI (v3)")
  .version("0.2.0");

function ensureDir(p: string) {
  fs.mkdirSync(p, { recursive: true });
}

function parseTimestampSec(input: string): number {
  if (input.includes(":")) {
    const parts = input.split(":").map(Number);
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  const n = Number(input);
  if (Number.isNaN(n)) throw new Error(`Invalid timestamp: ${input}`);
  return n;
}

function writeDevModule(build: unknown) {
  const out = path.join(ENGINE_DIR, "src/generated/episode.ts");
  ensureDir(path.dirname(out));
  const content = `import type { BuildProps } from "../schema/build";\n\nexport const DEV_BUILD: BuildProps | null = ${JSON.stringify(build, null, 2)};\n`;
  fs.writeFileSync(out, content, "utf-8");
}

function probeDurationSec(filePath: string): number {
  const res = spawnSync(
    "ffprobe",
    [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "default=noprint_wrappers=1:nokey=1",
      filePath,
    ],
    { encoding: "utf-8" },
  );
  const val = Number((res.stdout ?? "").trim());
  return Number.isFinite(val) && val > 0 ? val : 0;
}

// 1. vp init <slug>
program
  .command("init <slug>")
  .description("Scaffold a new dual-track episode under episodes/<slug>/")
  .action((slug: string) => {
    const dir = episodeDir(slug);
    for (const sub of [
      "media",
      "assets/clips",
      "build/briefs",
      "build/stills",
    ]) {
      ensureDir(path.join(dir, sub));
    }

    const dirYaml = path.join(dir, "director.yaml");
    if (!fs.existsSync(dirYaml)) {
      fs.writeFileSync(
        dirYaml,
        `version: 2
meta:
  title: "${slug}"
  slug: "${slug}"
  accent: "#7C5CFF"
capture:
  mode: dual_canvas
  file: media/raw_dual.mkv
  cameraSide: left
  fps: 30
cleanup:
  padBeforeMs: 60
  padAfterMs: 80
  crossfadeMs: 25
  minSilenceMs: 600
  screenSpeedOnActiveSilence: 2.0
  keep_segments: []
content:
  script: script.md
  assets: assets/
captions:
  enabled: false
  style: pill

beats:
  - id: intro
    at: { seg: 0 }
    scene: scene_1
    widgets: []

wishlist: []
`,
        "utf-8",
      );
    }

    const scriptPath = path.join(dir, "script.md");
    if (!fs.existsSync(scriptPath)) {
      fs.writeFileSync(
        scriptPath,
        `# ${slug}\n\nFollow SCRIPT_TEMPLATE.md (Hook -> Problem -> Solution -> Prerequisites -> Technical Details -> Execution -> Issues/Fixes -> Recap).\n`,
        "utf-8",
      );
    }

    const cmdsPath = path.join(dir, "assets/commands.md");
    if (!fs.existsSync(cmdsPath)) {
      fs.writeFileSync(
        cmdsPath,
        `# Exact CLI Commands & URLs\n\nList exact commands used during your screen demo here so \`remotion-suggestion\` never guesses from Whisper.\n`,
        "utf-8",
      );
    }

    console.log(`Initialized episode at ${dir}`);
    console.log(
      `Next: drop your OBS 3840x1080 recording at media/raw_dual.mkv, then run \`npm run vp -- clean ${slug}\`.`,
    );
  });

// 2. vp clean <slug>
program
  .command("clean <slug>")
  .description("Transcribe raw recording with word timestamps, check screen motion, and propose keep_segments in director.yaml")
  .option("--model <model>", "Whisper model", "turbo")
  .option("--skip-transcribe", "Reuse existing build/raw_transcript.json")
  .action((slug: string, opts: { model: string; skipTranscribe?: boolean }) => {
    const dir = episodeDir(slug);
    const buildDir = path.join(dir, "build");
    ensureDir(buildDir);
    const director = loadDirectorYaml(dir);

    const isDual = director.capture.mode === "dual_canvas";
    const mediaRel = isDual ? director.capture.file : director.capture.camera;
    if (!mediaRel) {
      throw new Error("Missing capture.file (or capture.camera) in director.yaml.");
    }
    const mediaPath = path.join(dir, mediaRel);
    if (!fs.existsSync(mediaPath)) {
      throw new Error(`Raw media file not found: ${mediaPath}`);
    }

    const rawTranscriptPath = path.join(buildDir, "raw_transcript.json");
    if (!opts.skipTranscribe || !fs.existsSync(rawTranscriptPath)) {
      console.log(`Transcribing ${mediaRel} with whisper (${opts.model})...`);
      const res = spawnSync(
        "whisper",
        [
          mediaPath,
          "--model",
          opts.model,
          "--output_format",
          "json",
          "--output_dir",
          buildDir,
          "--word_timestamps",
          "True",
          "--initial_prompt",
          "Umm, uh, ah, er, let me show you.",
        ],
        { stdio: "inherit" },
      );
      if (res.status !== 0) {
        throw new Error(`whisper failed (exit ${res.status})`);
      }
      const base = path.basename(mediaPath, path.extname(mediaPath));
      const produced = path.join(buildDir, `${base}.json`);
      if (fs.existsSync(produced) && produced !== rawTranscriptPath) {
        fs.renameSync(produced, rawTranscriptPath);
      }
    }

    const transcript = loadWhisperTranscript(rawTranscriptPath);
    const totalSec =
      probeDurationSec(mediaPath) || getTranscriptDurationSec(transcript);

    const screenCheckFile = isDual
      ? mediaPath
      : path.join(dir, director.capture.screen ?? mediaRel);

    console.log("Analyzing screen motion (FFmpeg freezedetect)...");
    const freezeSpans = detectScreenFreezeSpans(screenCheckFile, {
      isDualCanvas: isDual,
      cameraSide: director.capture.cameraSide,
      screenCrop: director.capture.screenCrop,
    });

    const keepSegments = proposeKeepSegments(transcript, {
      totalDurationSec: totalSec,
      fps: director.capture.fps,
      minSilenceMs: director.cleanup.minSilenceMs,
      padBeforeMs: director.cleanup.padBeforeMs,
      padAfterMs: director.cleanup.padAfterMs,
      screenSpeedOnActiveSilence: director.cleanup.screenSpeedOnActiveSilence,
      freezeSpans,
    });

    director.cleanup.keep_segments = keepSegments;
    fs.writeFileSync(
      path.join(dir, "director.yaml"),
      stringifyYaml(director, { lineWidth: 110 }),
      "utf-8",
    );

    const speedups = keepSegments.filter((s) => s.speed > 1.0).length;
    console.log(
      `Proposed ${keepSegments.length} keep_segments (${speedups} silent-screen speedup span(s)) into director.yaml.`,
    );
    console.log(`Review keep_segments if needed, then run \`npm run vp -- cut ${slug}\`.`);
  });

// 3. vp cut <slug>
program
  .command("cut <slug>")
  .description("Apply keep_segments in exact lockstep via FFmpeg -> build/clean_camera.mp4, build/clean_screen.mp4, clean_transcript.json, cut_boundaries.json")
  .action((slug: string) => {
    const dir = episodeDir(slug);
    const buildDir = path.join(dir, "build");
    ensureDir(buildDir);
    const director = loadDirectorYaml(dir);

    const rawTranscriptPath = path.join(buildDir, "raw_transcript.json");
    if (!fs.existsSync(rawTranscriptPath)) {
      throw new Error(`raw_transcript.json not found. Run \`vp clean ${slug}\` first.`);
    }

    const rawTranscript = loadWhisperTranscript(rawTranscriptPath);
    const keepSegments = director.cleanup.keep_segments;

    const { cameraOut, screenOut } = runLockstepCut(dir, director, keepSegments);
    const remapped = remapTranscriptToClean(rawTranscript, keepSegments);

    fs.writeFileSync(
      path.join(buildDir, "clean_transcript.json"),
      JSON.stringify(remapped.cleanTranscript, null, 2),
      "utf-8",
    );
    fs.writeFileSync(
      path.join(buildDir, "cut_boundaries.json"),
      JSON.stringify(remapped.cutBoundariesSec, null, 2),
      "utf-8",
    );

    console.log(`Lockstep cut complete (${remapped.totalCleanDurationSec.toFixed(1)}s):`);
    console.log(`  - ${cameraOut}`);
    console.log(`  - ${screenOut}`);
    console.log(`  - ${remapped.cutBoundariesSec.length} cut boundaries recorded.`);
  });

// 4. vp context <slug>
program
  .command("context <slug>")
  .description("Pack clean transcript, cut_boundaries, script, assets, catalog, and editorial rules into build/context.md")
  .action((slug: string) => {
    const dir = episodeDir(slug);
    const director = loadDirectorYaml(dir);
    const buildDir = path.join(dir, "build");
    ensureDir(buildDir);

    const cleanPath = path.join(buildDir, "clean_transcript.json");
    const rawPath = path.join(buildDir, "raw_transcript.json");
    const tPath = fs.existsSync(cleanPath) ? cleanPath : rawPath;
    const compact = fs.existsSync(tPath)
      ? formatCompactTranscript(loadWhisperTranscript(tPath))
      : "_(Transcript missing — run `vp clean` + `vp cut`)_";

    const cutsPath = path.join(buildDir, "cut_boundaries.json");
    const cutBoundaries = fs.existsSync(cutsPath)
      ? (JSON.parse(fs.readFileSync(cutsPath, "utf-8")) as number[])
      : [];

    const scriptPath = director.content.script
      ? path.join(dir, director.content.script)
      : null;
    const scriptBody =
      scriptPath && fs.existsSync(scriptPath)
        ? fs.readFileSync(scriptPath, "utf-8").trim()
        : "_(No script.md provided)_";

    const assetsDir = director.content.assets
      ? path.join(dir, director.content.assets)
      : null;
    const assetBlocks: string[] = [];
    if (assetsDir && fs.existsSync(assetsDir)) {
      for (const e of fs.readdirSync(assetsDir, { withFileTypes: true })) {
        if (e.isFile() && /\.(md|txt|sh|json|yaml|yml|ts|js|py)$/i.test(e.name)) {
          const content = fs.readFileSync(path.join(assetsDir, e.name), "utf-8").trim();
          assetBlocks.push(`### \`assets/${e.name}\`\n\`\`\`\n${content}\n\`\`\``);
        }
      }
    }

    const rulesYaml = fs.existsSync(RULES_PATH)
      ? fs.readFileSync(RULES_PATH, "utf-8").trim()
      : "";

    const contextMd = `# Context Bundle: \`${slug}\`

## 1. Clean Transcript (Post-Cut Master Clock)
\`\`\`
${compact}
\`\`\`

## 2. Jump-Cut Boundaries (Bridge These!)
${
  cutBoundaries.length > 0
    ? cutBoundaries.map((s, i) => `- Cut #${i + 1}: \`${s.toFixed(2)}s\``).join("\n")
    : "_(No jump cuts recorded)_"
}

## 3. Script / Notes (Content Truth)
${scriptBody}

## 4. Assets (Exact Commands, Code, Links)
${assetBlocks.length > 0 ? assetBlocks.join("\n\n") : "_(No text assets found)_"}

## 5. 3-Scene Layout System
- \`scene_1\`: Left 2/3 stage (1216x984) + Right 1/3 talking-head camera (supports \`cameraPunch: 1.08\` to bridge jump cuts)
- \`scene_2\`: 92% styled screen showcase + smooth region \`zoom\` + small bottom-right PiP (add \`callout\` command bars here)
- \`scene_3\`: 100% full-screen theory/intro (1920x1080, camera hidden while voiceover continues)

## 6. Local Widget Catalog
${generateWidgetCatalogMarkdown()}

## 7. Editorial Rulebook (\`editorial.yaml\`)
\`\`\`yaml
${rulesYaml}
\`\`\`
`;

    const outPath = path.join(buildDir, "context.md");
    fs.writeFileSync(outPath, contextMd, "utf-8");
    console.log(`Wrote context bundle: ${outPath}`);
  });

// 5. vp validate <slug>
program
  .command("validate <slug>")
  .description("Validate director.yaml schema, widget props, and phrase anchors")
  .action(async (slug: string) => {
    const dir = episodeDir(slug);
    const res = await compileEpisodeDir(dir);
    console.log(
      `OK: ${slug} (${res.build.beats.length} beats, ${(res.build.durationInFrames / res.build.fps).toFixed(1)}s)`,
    );
    for (const w of res.warnings) {
      console.warn(`  [warn] ${w}`);
    }
  });

// 6. vp lint <slug>
program
  .command("lint <slug>")
  .description("Check editorial pacing, density, jump-cut bridges, scene compatibility, and needsReview flags")
  .action(async (slug: string) => {
    const dir = episodeDir(slug);
    const res = await compileEpisodeDir(dir);
    const issues = lintDirector(res.director, res.build);

    if (issues.length === 0) {
      console.log(`PASS: ${slug} has 0 lint issues.`);
      return;
    }

    let errors = 0;
    for (const iss of issues) {
      if (iss.severity === "error") errors++;
      console.log(`[${iss.severity.toUpperCase()}] (${iss.rule}) ${iss.message}`);
    }
    if (errors > 0) {
      process.exitCode = 1;
    }
  });

// 7. vp compile <slug>
program
  .command("compile <slug>")
  .description("Compile director.yaml -> build/build_props.json + build/briefs/*.md")
  .action(async (slug: string) => {
    const dir = episodeDir(slug);
    const res = await compileEpisodeDir(dir);
    const buildDir = path.join(dir, "build");
    ensureDir(buildDir);

    const outPath = path.join(buildDir, "build_props.json");
    fs.writeFileSync(
      outPath,
      JSON.stringify({ build: res.build }, null, 2),
      "utf-8",
    );
    console.log(`Compiled: ${outPath}`);

    const writtenBriefs = writeBriefFiles(
      path.join(buildDir, "briefs"),
      res.briefs,
    );
    for (const b of writtenBriefs) {
      console.log(`Exported HyperFrames brief: ${b}`);
    }

    for (const w of res.warnings) {
      console.warn(`  [warn] ${w}`);
    }
  });

// 8. vp dev <slug>
program
  .command("dev <slug>")
  .description("Watch director.yaml, hot-compile to src/generated/episode.ts, and launch Remotion Studio")
  .action(async (slug: string) => {
    const dir = episodeDir(slug);

    const rebuild = async () => {
      try {
        const res = await compileEpisodeDir(dir);
        writeDevModule(res.build);
        writeBriefFiles(path.join(dir, "build/briefs"), res.briefs);
        console.log(
          `[vp dev] Compiled ${slug} (${res.build.beats.length} beats, ${res.build.durationInFrames} frames)`,
        );
      } catch (err) {
        console.error(`[vp dev] Compile error:\n${(err as Error).message}`);
      }
    };

    await rebuild();

    const watcher = chokidar.watch(path.join(dir, "director.yaml"), {
      ignoreInitial: true,
    });
    watcher.on("change", () => {
      void rebuild();
    });

    const studio = spawn("npx", ["remotion", "studio", "--public-dir", dir], {
      cwd: ENGINE_DIR,
      stdio: "inherit",
    });

    studio.on("exit", (code) => {
      void watcher.close();
      process.exit(code ?? 0);
    });
  });

// 9. vp still <slug>
program
  .command("still <slug>")
  .description("Render PNG frame(s) into build/stills/ for visual verification")
  .option("--at <time>", "Timestamp in seconds or mm:ss")
  .option("--beat <beatId>", "Render midpoint of a specific beat")
  .option("--contact-sheet", "Render midpoint PNG for every beat/widget")
  .option("--scale <n>", "Scale factor", "0.5")
  .action(
    async (
      slug: string,
      opts: { at?: string; beat?: string; contactSheet?: boolean; scale: string },
    ) => {
      const dir = episodeDir(slug);
      const res = await compileEpisodeDir(dir);
      const buildDir = path.join(dir, "build");
      const stillsDir = path.join(buildDir, "stills");
      ensureDir(stillsDir);

      const propsPath = path.join(buildDir, "build_props.json");
      fs.writeFileSync(
        propsPath,
        JSON.stringify({ build: res.build }, null, 2),
        "utf-8",
      );

      const targets: Array<{ name: string; frame: number }> = [];

      if (opts.contactSheet) {
        for (const beat of res.build.beats) {
          if (beat.widgets.length === 0) {
            targets.push({
              name: `${beat.id}.png`,
              frame: beat.from + Math.floor(beat.durationInFrames / 2),
            });
          } else {
            for (const w of beat.widgets) {
              targets.push({
                name: `${w.id}.png`,
                frame: beat.from + w.from + Math.floor(w.durationInFrames / 2),
              });
            }
          }
        }
      } else if (opts.beat) {
        const beat = res.build.beats.find((b) => b.id === opts.beat);
        if (!beat) throw new Error(`Beat "${opts.beat}" not found.`);
        targets.push({
          name: `${beat.id}.png`,
          frame: beat.from + Math.floor(beat.durationInFrames / 2),
        });
      } else if (opts.at) {
        const sec = parseTimestampSec(opts.at);
        const frame = Math.min(
          res.build.durationInFrames - 1,
          Math.max(0, Math.round(sec * res.build.fps)),
        );
        targets.push({ name: `frame-${frame}.png`, frame });
      } else {
        targets.push({ name: "frame-0.png", frame: 0 });
      }

      for (const t of targets) {
        const outFile = path.join(stillsDir, t.name);
        console.log(`Rendering still ${t.name} (frame ${t.frame})...`);
        const run = spawnSync(
          "npx",
          [
            "remotion",
            "still",
            "Episode",
            outFile,
            `--frame=${t.frame}`,
            `--scale=${opts.scale}`,
            `--props=${propsPath}`,
            `--public-dir=${dir}`,
          ],
          { cwd: ENGINE_DIR, stdio: "inherit" },
        );
        if (run.status !== 0) {
          throw new Error(`remotion still failed for ${t.name}`);
        }
      }
    },
  );

// 10. vp render <slug>
program
  .command("render <slug>")
  .description("Render the final 1920x1080 MP4 into episodes/<slug>/build/out.mp4")
  .option("--frames <range>", "Optional frame range e.g. 0-300")
  .action(async (slug: string, opts: { frames?: string }) => {
    const dir = episodeDir(slug);
    const res = await compileEpisodeDir(dir);
    const buildDir = path.join(dir, "build");
    ensureDir(buildDir);

    const propsPath = path.join(buildDir, "build_props.json");
    fs.writeFileSync(
      propsPath,
      JSON.stringify({ build: res.build }, null, 2),
      "utf-8",
    );

    const outMp4 = path.join(buildDir, "out.mp4");
    const args = [
      "remotion",
      "render",
      "Episode",
      outMp4,
      `--props=${propsPath}`,
      `--public-dir=${dir}`,
    ];
    if (opts.frames) args.push(`--frames=${opts.frames}`);

    const run = spawnSync("npx", args, { cwd: ENGINE_DIR, stdio: "inherit" });
    if (run.status !== 0) {
      process.exit(run.status ?? 1);
    }
    console.log(`Rendered final video: ${outMp4}`);
  });

program.parseAsync(process.argv).catch((err: unknown) => {
  console.error((err as Error).message ?? err);
  process.exit(1);
});
