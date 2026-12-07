import { spawnSync } from "node:child_process";
import type { KeepSegment } from "../../src/schema/director";
import type { WhisperTranscript, WhisperWord } from "./whisper";

export interface TimeSpan {
  start: number;
  end: number;
}

const FILLER_WORDS = new Set([
  "um",
  "umm",
  "ummm",
  "uh",
  "uhh",
  "uhhh",
  "ah",
  "ahh",
  "er",
  "erm",
]);

function normFiller(word: string): string {
  return word
    .toLowerCase()
    .replace(/[^a-z]+/g, "")
    .trim();
}

function snapFrame(sec: number, fps: number): number {
  return Math.round(sec * fps) / fps;
}

/**
 * Runs FFmpeg `freezedetect` on the screen region to find spans where the screen is STATIC.
 * Any silent span NOT covered by a freeze span has active screen motion (typing/scrolling/output)
 * and will be kept or sped up instead of deleted.
 */
export function detectScreenFreezeSpans(
  mediaPath: string,
  options: {
    isDualCanvas: boolean;
    cameraSide: "left" | "right";
    screenCrop?: { x: number; y: number; w: number; h: number };
    minDurationSec?: number;
  },
): TimeSpan[] {
  const cropFilter = options.screenCrop
    ? `crop=${options.screenCrop.w}:${options.screenCrop.h}:${options.screenCrop.x}:${options.screenCrop.y},`
    : options.isDualCanvas
      ? options.cameraSide === "left"
        ? "crop=iw/2:ih:iw/2:0,"
        : "crop=iw/2:ih:0:0,"
      : "";
  const minDur = options.minDurationSec ?? 0.5;
  const vf = `${cropFilter}freezedetect=n=0.003:d=${minDur}`;

  const res = spawnSync(
    "ffmpeg",
    ["-hide_banner", "-i", mediaPath, "-vf", vf, "-map", "0:v:0", "-f", "null", "-"],
    { encoding: "utf-8" },
  );

  const stderr = res.stderr ?? "";
  const spans: TimeSpan[] = [];
  let currentStart: number | null = null;

  for (const line of stderr.split("\n")) {
    const startMatch = line.match(/freeze_start:\s*([0-9.]+)/);
    if (startMatch) {
      currentStart = Number(startMatch[1]);
    }
    const endMatch = line.match(/freeze_end:\s*([0-9.]+)/);
    if (endMatch && currentStart !== null) {
      spans.push({ start: currentStart, end: Number(endMatch[1]) });
      currentStart = null;
    }
  }

  return spans;
}

function overlapRatio(span: TimeSpan, freezes: TimeSpan[]): number {
  const len = span.end - span.start;
  if (len <= 0) return 1;
  let covered = 0;
  for (const f of freezes) {
    const s = Math.max(span.start, f.start);
    const e = Math.min(span.end, f.end);
    if (e > s) covered += e - s;
  }
  return covered / len;
}

export interface CleanProposalOptions {
  totalDurationSec: number;
  fps: number;
  minSilenceMs: number;
  padBeforeMs: number;
  padAfterMs: number;
  screenSpeedOnActiveSilence: number;
  freezeSpans: TimeSpan[];
}

/**
 * Generates screen-aware `keep_segments` from word timestamps + screen freeze spans:
 * - Filler words ("um", "uh", "ah") -> cut
 * - Silent gaps >= minSilenceMs where screen is static (>70% frozen) -> cut
 * - Silent gaps >= minSilenceMs where screen is active (moving/typing) -> keep at `screenSpeedOnActiveSilence` (e.g. 2x)
 */
export function proposeKeepSegments(
  transcript: WhisperTranscript,
  opts: CleanProposalOptions,
): KeepSegment[] {
  const words: WhisperWord[] = [];
  for (const seg of transcript.segments) {
    if (seg.words && seg.words.length > 0) {
      words.push(...seg.words);
    } else {
      words.push({ word: seg.text, start: seg.start, end: seg.end });
    }
  }

  if (words.length === 0) {
    return [
      {
        start: 0,
        end: snapFrame(opts.totalDurationSec, opts.fps),
        speed: 1.0,
        reason: "no speech detected; kept full clip",
      },
    ];
  }

  const minSilenceSec = opts.minSilenceMs / 1000;
  const padBefore = opts.padBeforeMs / 1000;
  const padAfter = opts.padAfterMs / 1000;

  // Build initial speech intervals (excluding filler words)
  const speechSpans: TimeSpan[] = [];
  for (const w of words) {
    if (FILLER_WORDS.has(normFiller(w.word))) {
      continue;
    }
    const start = Math.max(0, w.start - padBefore);
    const end = Math.min(opts.totalDurationSec, w.end + padAfter);
    if (speechSpans.length > 0) {
      const prev = speechSpans[speechSpans.length - 1];
      if (start - prev.end < minSilenceSec) {
        prev.end = Math.max(prev.end, end);
        continue;
      }
    }
    speechSpans.push({ start, end });
  }

  // Insert speed-up segments for silent spans that have active screen motion
  const result: KeepSegment[] = [];
  for (let i = 0; i < speechSpans.length; i++) {
    const cur = speechSpans[i];

    if (i > 0) {
      const prev = speechSpans[i - 1];
      const gap: TimeSpan = { start: prev.end, end: cur.start };
      const gapLen = gap.end - gap.start;

      if (gapLen >= minSilenceSec) {
        const frozenFrac =
          opts.freezeSpans.length > 0
            ? overlapRatio(gap, opts.freezeSpans)
            : 1.0;

        if (frozenFrac < 0.7) {
          // Screen is actively moving during silence -> preserve at speed-up!
          result.push({
            start: snapFrame(gap.start, opts.fps),
            end: snapFrame(gap.end, opts.fps),
            speed: opts.screenSpeedOnActiveSilence,
            reason: `silent screen activity (${Math.round((1 - frozenFrac) * 100)}% motion) -> ${opts.screenSpeedOnActiveSilence}x`,
          });
        }
      }
    }

    const s = snapFrame(cur.start, opts.fps);
    const e = snapFrame(cur.end, opts.fps);
    if (e > s) {
      result.push({
        start: s,
        end: e,
        speed: 1.0,
        reason: "speech",
      });
    }
  }

  return result;
}
