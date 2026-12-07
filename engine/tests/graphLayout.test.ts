import { describe, expect, it } from "vitest";
import { resolveDataFlowLayout } from "../cli/lib/graphLayout";
import type { WhisperTranscript } from "../cli/lib/whisper";

const TRANSCRIPT: WhisperTranscript = {
  segments: [
    {
      id: 0,
      start: 0,
      end: 12,
      text: "server connects to Qwen then switches to Flint",
      words: [
        { word: " server", start: 0, end: 1 },
        { word: " connects", start: 1, end: 2 },
        { word: " to", start: 2, end: 2.5 },
        { word: " Qwen", start: 2.5, end: 4 },
        { word: " then", start: 4, end: 5 },
        { word: " switches", start: 5, end: 6 },
        { word: " to", start: 6, end: 7 },
        { word: " Flint", start: 7, end: 9 },
      ],
    },
  ],
};

describe("resolveDataFlowLayout", () => {
  it("runs elkjs auto-layout and resolves stateful active/disabled steps", async () => {
    const resolved = await resolveDataFlowLayout(
      {
        direction: "LR",
        pulse: true,
        nodes: [
          { id: "server", label: "llama-swap", shape: "rect", icon: "server" },
          { id: "qwen", label: "Qwen", shape: "rect", icon: "cpu" },
          { id: "flint", label: "Flint", shape: "rect", icon: "sparkles" },
        ],
        edges: [
          { id: "e_qwen", from: "server", to: "qwen", dashed: false },
          { id: "e_flint", from: "server", to: "flint", dashed: false },
        ],
        steps: [
          { at: { seg: 0, phrase: "server", edge: "start", offset: 0 }, states: { server: "active" } },
          { at: { seg: 0, phrase: "Qwen", edge: "start", offset: 0 }, states: { qwen: "active", e_qwen: "active" } },
          {
            at: { seg: 0, phrase: "Flint", edge: "start", offset: 0 },
            states: { qwen: "disabled", e_qwen: "disabled", flint: "active", e_flint: "active" },
          },
        ],
      },
      0,
      30,
      TRANSCRIPT,
      "test-flow",
    );

    expect(resolved.nodes).toHaveLength(3);
    expect(resolved.edges).toHaveLength(2);
    expect(resolved.steps[2].fromFrame).toBe(210);
    expect(resolved.steps[2].states.qwen).toBe("disabled");
    expect(resolved.steps[2].states.flint).toBe("active");
  });

  it("respects manual x/y pin overrides", async () => {
    const resolved = await resolveDataFlowLayout(
      {
        direction: "LR",
        pulse: true,
        nodes: [
          { id: "a", label: "A", shape: "rect", x: 50, y: 80 },
          { id: "b", label: "B", shape: "rect", x: 400, y: 200 },
        ],
        edges: [{ from: "a", to: "b", dashed: false }],
        steps: [],
      },
      0,
      30,
      TRANSCRIPT,
      "manual-flow",
    );

    expect(resolved.nodes[0].x).toBe(50);
    expect(resolved.nodes[1].x).toBe(400);
  });
});
