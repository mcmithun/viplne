import { describe, expect, it } from "vitest";
import { remapTranscriptToClean } from "../cli/lib/lockstepCut";
import type { WhisperTranscript } from "../cli/lib/whisper";

const RAW_TRANSCRIPT: WhisperTranscript = {
  segments: [
    {
      id: 0,
      start: 0.0,
      end: 4.0,
      text: " First part.",
      words: [
        { word: " First", start: 0.0, end: 2.0 },
        { word: " part.", start: 2.0, end: 4.0 },
      ],
    },
    {
      id: 1,
      start: 6.0,
      end: 10.0,
      text: " Second part.",
      words: [
        { word: " Second", start: 6.0, end: 8.0 },
        { word: " part.", start: 8.0, end: 10.0 },
      ],
    },
  ],
};

describe("remapTranscriptToClean", () => {
  it("remaps word timestamps across cuts and records exact cut boundaries", () => {
    const res = remapTranscriptToClean(RAW_TRANSCRIPT, [
      { start: 0.0, end: 4.0, speed: 1.0 },
      { start: 6.0, end: 10.0, speed: 1.0 },
    ]);

    expect(res.totalCleanDurationSec).toBe(8.0);
    expect(res.cutBoundariesSec).toEqual([4.0]);
    expect(res.cleanTranscript.segments).toHaveLength(2);
    expect(res.cleanTranscript.segments[1].start).toBe(4.0);
    expect(res.cleanTranscript.segments[1].end).toBe(8.0);
  });

  it("accounts for 2x speedup segments when computing clean duration", () => {
    const res = remapTranscriptToClean(RAW_TRANSCRIPT, [
      { start: 0.0, end: 4.0, speed: 1.0 },
      { start: 4.0, end: 6.0, speed: 2.0 }, // 2s raw -> 1s clean (no jump cut)
      { start: 6.0, end: 10.0, speed: 1.0 },
    ]);

    expect(res.totalCleanDurationSec).toBe(9.0);
    expect(res.cutBoundariesSec).toEqual([]);
    expect(res.cleanTranscript.segments[1].start).toBe(5.0);
  });
});
