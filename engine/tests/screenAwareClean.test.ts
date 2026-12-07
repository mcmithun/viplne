import { describe, expect, it } from "vitest";
import { proposeKeepSegments } from "../cli/lib/screenAwareClean";
import type { WhisperTranscript } from "../cli/lib/whisper";

const TRANSCRIPT_WITH_SILENCES: WhisperTranscript = {
  segments: [
    {
      id: 0,
      start: 0.0,
      end: 3.0,
      text: " Hello um world",
      words: [
        { word: " Hello", start: 0.0, end: 1.0 },
        { word: " um", start: 1.1, end: 1.6 },
        { word: " world", start: 2.5, end: 3.0 },
      ],
    },
    {
      id: 1,
      start: 7.0,
      end: 10.0,
      text: " Now it finished.",
      words: [
        { word: " Now", start: 7.0, end: 8.0 },
        { word: " it", start: 8.0, end: 8.5 },
        { word: " finished.", start: 8.5, end: 10.0 },
      ],
    },
  ],
};

describe("proposeKeepSegments (screen-aware cleanup)", () => {
  it("cuts filler words and static-screen silence, but preserves active-screen silence at 2x speed", () => {
    // Freeze span covers 1.0-2.5 (static screen during 'um'),
    // while 3.0-7.0 is NOT frozen (terminal actively scrolling during silence!).
    const segments = proposeKeepSegments(TRANSCRIPT_WITH_SILENCES, {
      totalDurationSec: 10.0,
      fps: 30,
      minSilenceMs: 600,
      padBeforeMs: 60,
      padAfterMs: 80,
      screenSpeedOnActiveSilence: 2.0,
      freezeSpans: [{ start: 1.0, end: 2.6 }],
    });

    // Should have: speech(0..1.08), speech(2.44..3.08), speedup(3.08..6.94 @ 2x), speech(6.94..10.0)
    const speedup = segments.find((s) => s.speed === 2.0);
    expect(speedup).toBeDefined();
    expect(speedup!.start).toBeGreaterThanOrEqual(3.0);
    expect(speedup!.end).toBeLessThanOrEqual(7.0);

    // The static-screen filler gap (~1.08..2.44) must NOT be kept
    const hasFillerGap = segments.some((s) => s.start <= 1.2 && s.end >= 2.3);
    expect(hasFillerGap).toBe(false);
  });
});
