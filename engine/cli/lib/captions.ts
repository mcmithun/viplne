import { createTikTokStyleCaptions, type Caption } from "@remotion/captions";
import type { CaptionPage } from "../../src/schema/build";
import type { WhisperTranscript } from "./whisper";

export function buildCaptionPages(transcript: WhisperTranscript): CaptionPage[] {
  const captions: Caption[] = [];

  for (const seg of transcript.segments) {
    if (seg.words && seg.words.length > 0) {
      for (const w of seg.words) {
        captions.push({
          text: w.word,
          startMs: Math.round(w.start * 1000),
          endMs: Math.round(w.end * 1000),
          timestampMs: Math.round(((w.start + w.end) / 2) * 1000),
          confidence: w.probability ?? null,
        });
      }
    } else {
      captions.push({
        text: seg.text,
        startMs: Math.round(seg.start * 1000),
        endMs: Math.round(seg.end * 1000),
        timestampMs: Math.round(((seg.start + seg.end) / 2) * 1000),
        confidence: null,
      });
    }
  }

  if (captions.length === 0) return [];

  const { pages } = createTikTokStyleCaptions({
    captions,
    combineTokensWithinMilliseconds: 1200,
  });

  return pages.map((p) => ({
    text: p.text,
    startMs: p.startMs,
    durationMs: p.durationMs,
    tokens: p.tokens.map((t) => ({
      text: t.text,
      fromMs: t.fromMs,
      toMs: t.toMs,
    })),
  }));
}
