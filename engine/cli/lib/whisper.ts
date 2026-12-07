import fs from "node:fs";

export interface WhisperWord {
  word: string;
  start: number;
  end: number;
  probability?: number;
}

export interface WhisperSegment {
  id: number;
  start: number;
  end: number;
  text: string;
  words?: WhisperWord[];
}

export interface WhisperTranscript {
  text?: string;
  language?: string;
  segments: WhisperSegment[];
}

export function loadWhisperTranscript(filePath: string): WhisperTranscript {
  const raw = fs.readFileSync(filePath, "utf-8");
  const parsed = JSON.parse(raw) as WhisperTranscript;
  if (!Array.isArray(parsed.segments)) {
    throw new Error(`Invalid Whisper JSON (missing segments[]): ${filePath}`);
  }
  return parsed;
}

export function getTranscriptDurationSec(transcript: WhisperTranscript): number {
  if (transcript.segments.length === 0) return 0;
  return Math.max(...transcript.segments.map((s) => s.end));
}

export function formatMmSs(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function formatCompactTranscript(transcript: WhisperTranscript): string {
  return transcript.segments
    .map(
      (seg) =>
        `[seg ${seg.id} | ${formatMmSs(seg.start)}-${formatMmSs(seg.end)}] ${seg.text.trim()}`,
    )
    .join("\n");
}
