import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import type { DirectorConfig, KeepSegment } from "../../src/schema/director";
import type { WhisperSegment, WhisperTranscript, WhisperWord } from "./whisper";

export interface RemapResult {
  cleanTranscript: WhisperTranscript;
  cutBoundariesSec: number[];
  totalCleanDurationSec: number;
}

/**
 * Deterministically maps raw word timestamps onto the post-cut timeline,
 * accounting for per-segment speed (e.g. 1.0x speech or 2.0x silent screen action).
 */
export function remapTranscriptToClean(
  raw: WhisperTranscript,
  keepSegments: KeepSegment[],
): RemapResult {
  const cutBoundariesSec: number[] = [];
  const mappedRanges: Array<{
    rawStart: number;
    rawEnd: number;
    cleanStart: number;
    cleanEnd: number;
    speed: number;
  }> = [];

  let cursor = 0;
  for (let i = 0; i < keepSegments.length; i++) {
    const seg = keepSegments[i];
    const speed = seg.speed ?? 1.0;
    const outDur = (seg.end - seg.start) / speed;
    if (i > 0) {
      const prev = keepSegments[i - 1];
      // Record a jump cut if raw media actually skipped forward
      if (seg.start - prev.end > 0.05) {
        cutBoundariesSec.push(Number(cursor.toFixed(3)));
      }
    }
    mappedRanges.push({
      rawStart: seg.start,
      rawEnd: seg.end,
      cleanStart: cursor,
      cleanEnd: cursor + outDur,
      speed,
    });
    cursor += outDur;
  }

  const mapTime = (t: number): number | null => {
    for (const r of mappedRanges) {
      if (t >= r.rawStart - 0.02 && t <= r.rawEnd + 0.02) {
        const clamped = Math.max(r.rawStart, Math.min(r.rawEnd, t));
        return r.cleanStart + (clamped - r.rawStart) / r.speed;
      }
    }
    return null;
  };

  const cleanSegments: WhisperSegment[] = [];
  let nextSegId = 0;

  for (const seg of raw.segments) {
    const rawWords: WhisperWord[] =
      seg.words && seg.words.length > 0
        ? seg.words
        : [{ word: seg.text, start: seg.start, end: seg.end }];

    const keptWords: WhisperWord[] = [];
    for (const w of rawWords) {
      const mid = (w.start + w.end) / 2;
      if (mapTime(mid) === null) continue;
      const cs = mapTime(w.start) ?? mapTime(mid)!;
      const ce = mapTime(w.end) ?? Math.max(cs + 0.05, mapTime(mid)!);
      keptWords.push({
        word: w.word,
        start: Number(cs.toFixed(3)),
        end: Number(Math.max(cs + 0.02, ce).toFixed(3)),
        probability: w.probability,
      });
    }

    if (keptWords.length > 0) {
      cleanSegments.push({
        id: nextSegId++,
        start: keptWords[0].start,
        end: keptWords[keptWords.length - 1].end,
        text: keptWords.map((w) => w.word).join("").trim(),
        words: keptWords,
      });
    }
  }

  return {
    cleanTranscript: {
      language: raw.language,
      text: cleanSegments.map((s) => s.text).join(" "),
      segments: cleanSegments,
    },
    cutBoundariesSec,
    totalCleanDurationSec: Number(cursor.toFixed(3)),
  };
}

/**
 * Runs FFmpeg to split and trim camera + screen in exact lockstep into:
 *   - build/clean_camera.mp4 (with audio)
 *   - build/clean_screen.mp4 (muted)
 */
export function runLockstepCut(
  epDir: string,
  director: DirectorConfig,
  keepSegments: KeepSegment[],
): { cameraOut: string; screenOut: string } {
  const buildDir = path.join(epDir, "build");
  fs.mkdirSync(buildDir, { recursive: true });

  const cameraOut = path.join(buildDir, "clean_camera.mp4");
  const screenOut = path.join(buildDir, "clean_screen.mp4");
  const fps = director.capture.fps ?? 30;

  if (keepSegments.length === 0) {
    throw new Error("No keep_segments in director.yaml. Run `vp clean <slug>` first.");
  }

  const isDual = director.capture.mode === "dual_canvas";
  const inputs: string[] = [];

  if (isDual) {
    if (!director.capture.file) {
      throw new Error("capture.file is required when capture.mode is 'dual_canvas'.");
    }
    const rawFile = path.join(epDir, director.capture.file);
    if (!fs.existsSync(rawFile)) {
      throw new Error(`Dual-canvas recording not found: ${rawFile}`);
    }
    inputs.push("-i", rawFile);
  } else {
    if (!director.capture.camera || !director.capture.screen) {
      throw new Error("capture.camera and capture.screen are required for 'separate_tracks'.");
    }
    inputs.push(
      "-i",
      path.join(epDir, director.capture.camera),
      "-i",
      path.join(epDir, director.capture.screen),
    );
  }

  const camCrop = director.capture.cameraCrop
    ? `crop=${director.capture.cameraCrop.w}:${director.capture.cameraCrop.h}:${director.capture.cameraCrop.x}:${director.capture.cameraCrop.y},`
    : isDual
      ? director.capture.cameraSide === "left"
        ? "crop=iw/2:ih:0:0,"
        : "crop=iw/2:ih:iw/2:0,"
      : "";
  const scrCrop = director.capture.screenCrop
    ? `crop=${director.capture.screenCrop.w}:${director.capture.screenCrop.h}:${director.capture.screenCrop.x}:${director.capture.screenCrop.y},`
    : isDual
      ? director.capture.cameraSide === "left"
        ? "crop=iw/2:ih:iw/2:0,"
        : "crop=iw/2:ih:0:0,"
      : "";

  const camFilterParts: string[] = [];
  const camConcatInputs: string[] = [];
  const scrFilterParts: string[] = [];
  const scrConcatInputs: string[] = [];

  keepSegments.forEach((seg, idx) => {
    const sp = seg.speed ?? 1.0;
    const s = seg.start.toFixed(4);
    const e = seg.end.toFixed(4);

    // Camera video + audio
    camFilterParts.push(
      `[0:v]${camCrop}trim=start=${s}:end=${e},setpts=(PTS-STARTPTS)/${sp},fps=${fps},scale=1920:1080[cv${idx}]`,
    );
    const atempo =
      sp === 1.0
        ? ""
        : sp <= 2.0
          ? `,atempo=${sp}`
          : `,atempo=2.0,atempo=${(sp / 2.0).toFixed(3)}`;
    const vol = sp > 1.05 ? ",volume=0" : "";
    camFilterParts.push(
      `[0:a]atrim=start=${s}:end=${e},asetpts=PTS-STARTPTS${atempo}${vol}[ca${idx}]`,
    );
    camConcatInputs.push(`[cv${idx}][ca${idx}]`);

    // Screen video (muted)
    const scrIn = isDual ? "0:v" : "1:v";
    scrFilterParts.push(
      `[${scrIn}]${scrCrop}trim=start=${s}:end=${e},setpts=(PTS-STARTPTS)/${sp},fps=${fps},scale=1920:1080[sv${idx}]`,
    );
    scrConcatInputs.push(`[sv${idx}]`);
  });

  const n = keepSegments.length;
  const loudnorm = director.capture.normalizeAudio
    ? ";[cama_raw]loudnorm=I=-16:TP=-1.5:LRA=11[cama]"
    : "";
  const camAudioOut = director.capture.normalizeAudio ? "[cama_raw]" : "[cama]";
  const camGraph = `${camFilterParts.join(";")};${camConcatInputs.join("")}concat=n=${n}:v=1:a=1[camv]${camAudioOut}${loudnorm}`;
  const scrGraph = `${scrFilterParts.join(";")};${scrConcatInputs.join("")}concat=n=${n}:v=1:a=0[scrv]`;

  // Render clean_camera.mp4
  const camRun = spawnSync(
    "ffmpeg",
    [
      "-y",
      ...inputs,
      "-filter_complex",
      camGraph,
      "-map",
      "[camv]",
      "-map",
      "[cama]",
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      "18",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-b:a",
      "192k",
      "-movflags",
      "+faststart",
      cameraOut,
    ],
    { stdio: "inherit" },
  );
  if (camRun.status !== 0) {
    throw new Error(`FFmpeg failed creating clean_camera.mp4 (exit ${camRun.status})`);
  }

  // Render clean_screen.mp4
  const scrRun = spawnSync(
    "ffmpeg",
    [
      "-y",
      ...inputs,
      "-filter_complex",
      scrGraph,
      "-map",
      "[scrv]",
      "-an",
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      "18",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      screenOut,
    ],
    { stdio: "inherit" },
  );
  if (scrRun.status !== 0) {
    throw new Error(`FFmpeg failed creating clean_screen.mp4 (exit ${scrRun.status})`);
  }

  return { cameraOut, screenOut };
}
