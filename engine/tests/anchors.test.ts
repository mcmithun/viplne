import { describe, expect, it } from "vitest";
import { resolveAnchorSec } from "../cli/lib/anchors";
import type { WhisperTranscript } from "../cli/lib/whisper";

const SAMPLE: WhisperTranscript = {
  segments: [
    {
      id: 0,
      start: 0.0,
      end: 4.0,
      text: " In this video we run llama swap.",
      words: [
        { word: " In", start: 0.0, end: 0.3 },
        { word: " this", start: 0.3, end: 0.6 },
        { word: " video", start: 0.6, end: 1.0 },
        { word: " we", start: 1.0, end: 1.3 },
        { word: " run", start: 1.3, end: 1.7 },
        { word: " llama", start: 1.7, end: 2.3 },
        { word: " swap.", start: 2.3, end: 4.0 },
      ],
    },
    {
      id: 1,
      start: 4.5,
      end: 9.0,
      text: " Switch to Flint and Flint connects.",
      words: [
        { word: " Switch", start: 4.5, end: 5.0 },
        { word: " to", start: 5.0, end: 5.3 },
        { word: " Flint", start: 5.3, end: 6.0 },
        { word: " and", start: 6.0, end: 6.4 },
        { word: " Flint", start: 6.4, end: 7.2 },
        { word: " connects.", start: 7.2, end: 9.0 },
      ],
    },
  ],
};

describe("resolveAnchorSec", () => {
  it("resolves raw time overrides and segment anchors", () => {
    expect(resolveAnchorSec({ t: 3.5 }, SAMPLE)).toBe(3.5);
    expect(resolveAnchorSec({ seg: 1, edge: "start", offset: 0 }, SAMPLE)).toBe(4.5);
  });

  it("resolves phrase anchors ignoring case and punctuation", () => {
    expect(
      resolveAnchorSec({ seg: 0, phrase: "Llama Swap", edge: "start", offset: 0 }, SAMPLE),
    ).toBe(1.7);
  });

  it("fails loudly on missing or ambiguous phrases", () => {
    expect(() =>
      resolveAnchorSec({ seg: 0, phrase: "missing words", edge: "start", offset: 0 }, SAMPLE),
    ).toThrow(/not found/i);

    expect(() =>
      resolveAnchorSec({ phrase: "Flint", edge: "start", offset: 0 }, SAMPLE),
    ).toThrow(/matched 2 times/i);

    expect(
      resolveAnchorSec({ phrase: "Flint", occurrence: 2, edge: "start", offset: 0 }, SAMPLE),
    ).toBe(6.4);
  });
});
