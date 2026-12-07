import React from "react";
import { AbsoluteFill } from "remotion";
import { ThemeProvider } from "../theme/ThemeProvider";
import { StageBackdrop } from "../layouts/LayoutStage";
import { ChapterCard } from "../widgets/chapterCard/ChapterCard";
import { BulletSlide } from "../widgets/bulletSlide/BulletSlide";
import { DataFlow } from "../widgets/dataFlow/DataFlow";
import { Callout } from "../widgets/callout/Callout";
import { AnimationClip } from "../widgets/animationClip/AnimationClip";
import { defaultAccent } from "../theme/theme";

const SAMPLE_DATAFLOW_RESOLVED = {
  width: 760,
  height: 260,
  nodes: [
    {
      id: "server",
      label: "llama-swap",
      icon: "server" as const,
      shape: "rect" as const,
      accent: "accent" as const,
      x: 20,
      y: 90,
      width: 210,
      height: 82,
    },
    {
      id: "qwen",
      label: "Qwen",
      icon: "cpu" as const,
      shape: "rect" as const,
      x: 470,
      y: 16,
      width: 200,
      height: 88,
    },
    {
      id: "flint",
      label: "Flint",
      icon: "sparkles" as const,
      shape: "rect" as const,
      accent: "success" as const,
      x: 470,
      y: 150,
      width: 200,
      height: 82,
    },
  ],
  edges: [
    {
      id: "e_qwen",
      from: "server",
      to: "qwen",
      label: "unloaded",
      dashed: false,
      points: [
        { x: 230, y: 120 },
        { x: 470, y: 60 },
      ],
    },
    {
      id: "e_flint",
      from: "server",
      to: "flint",
      label: "active",
      dashed: false,
      points: [
        { x: 230, y: 142 },
        { x: 470, y: 191 },
      ],
    },
  ],
  steps: [
    {
      fromFrame: 0,
      states: {
        server: "active" as const,
        qwen: "disabled" as const,
        e_qwen: "disabled" as const,
        flint: "active" as const,
        e_flint: "active" as const,
      },
    },
  ],
};

export const StyleBoard: React.FC<{ accent?: string }> = ({
  accent = defaultAccent,
}) => {
  return (
    <ThemeProvider accent={accent}>
      <AbsoluteFill>
        <StageBackdrop backdrop="gradient" />
        <div
          style={{
            position: "relative",
            zIndex: 10,
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gridTemplateRows: "1fr 1fr",
            gap: 24,
            padding: "28px 36px 168px 36px",
            width: "100%",
            height: "100%",
          }}
        >
          <ChapterCard
            variant="title"
            kicker="3-SCENE ENGINE"
            title="On-Demand Local LLMs"
            subtitle="Design-token typography, motion, and surfaces"
          />

          <BulletSlide
            eyebrow="Key Takeaways"
            heading="Why llama-swap?"
            items={[
              { title: "Single OpenAI-compatible endpoint" },
              { title: "Loads models on demand, frees VRAM" },
              { title: "Zero manual server restarts" },
            ]}
          />

          <DataFlow
            title="Stateful Model Switching"
            direction="LR"
            pulse
            nodes={[]}
            edges={[]}
            steps={[]}
            resolved={SAMPLE_DATAFLOW_RESOLVED}
          />

          <AnimationClip
            clip="assets/clips/under-the-hood.mp4"
            status="pending"
            engine="hyperframes"
            brief="Bespoke HyperFrames SVG diagram: VRAM meter empties Qwen and spins up Flint."
            cues={[]}
            resolved={{
              clipExists: false,
              durationSec: 12,
              cues: [
                { id: "qwen_on", atSec: 1.8 },
                { id: "qwen_down", atSec: 6.4 },
                { id: "flint_on", atSec: 8.9 },
              ],
            }}
          />
        </div>

        <Callout
          variant="command"
          label="Run in terminal"
          command="brew tap mostlygeek/llama-swap && brew install llama-swap"
          position="bottomCenter"
        />
      </AbsoluteFill>
    </ThemeProvider>
  );
};
