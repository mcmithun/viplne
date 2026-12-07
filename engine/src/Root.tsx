import "./index.css";
import React from "react";
import { Composition, type CalculateMetadataFunction } from "remotion";
import { EpisodeComposition } from "./compositions/Episode";
import { StyleBoard } from "./compositions/StyleBoard";
import type { BuildProps } from "./schema/build";
import { defaultAccent } from "./theme/theme";
import { DEV_BUILD } from "./generated/episode";

const DEFAULT_BUILD: BuildProps = {
  fps: 30,
  width: 1920,
  height: 1080,
  durationInFrames: 150,
  theme: { accent: defaultAccent },
  tracks: { cameraSrc: "", screenSrc: "" },
  cutBoundariesFrames: [],
  captions: { enabled: false, style: "pill", pages: [] },
  beats: [
    {
      id: "placeholder",
      from: 0,
      durationInFrames: 150,
      scene: "scene_3",
      cameraPunch: 1.0,
      screenStyle: { backdrop: "gradient", radius: 20, padding: 44 },
      zooms: [],
      widgets: [
        {
          id: "w-placeholder",
          widget: "titleCard",
          slot: "stage",
          from: 0,
          durationInFrames: 150,
          props: {
            variant: "title",
            kicker: "VIDEO PIPELINE v3",
            title: "Run `vp dev <slug>` to preview an episode",
            subtitle: "3-scene dual-track compositor ready.",
          },
        },
      ],
    },
  ],
};

const ACTIVE_DEFAULT = DEV_BUILD ?? DEFAULT_BUILD;

type EpisodeRootProps = {
  build: BuildProps;
};

const calculateEpisodeMetadata: CalculateMetadataFunction<EpisodeRootProps> = ({
  props,
}) => {
  const b = props.build ?? ACTIVE_DEFAULT;
  return {
    durationInFrames: Math.max(1, b.durationInFrames),
    fps: b.fps ?? 30,
    width: b.width ?? 1920,
    height: b.height ?? 1080,
    props: { build: b },
  };
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="Episode"
        component={EpisodeComposition}
        durationInFrames={ACTIVE_DEFAULT.durationInFrames}
        fps={ACTIVE_DEFAULT.fps}
        width={ACTIVE_DEFAULT.width}
        height={ACTIVE_DEFAULT.height}
        defaultProps={{ build: ACTIVE_DEFAULT }}
        calculateMetadata={calculateEpisodeMetadata}
      />

      <Composition
        id="StyleBoard"
        component={StyleBoard}
        durationInFrames={90}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ accent: defaultAccent }}
      />
    </>
  );
};
