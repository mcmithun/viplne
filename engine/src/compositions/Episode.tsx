import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import type { BuildProps } from "../schema/build";
import { ThemeProvider } from "../theme/ThemeProvider";
import { StageBackdrop, useInterpolatedScene } from "../layouts/LayoutStage";
import { CleanCameraVideo } from "../media/CleanCameraVideo";
import { CleanScreenVideo } from "../media/CleanScreenVideo";
import { Captions } from "../captions/Captions";
import { isWidgetName, widgetRegistry } from "../widgets/registry";

const EpisodeCanvas: React.FC<{ build: BuildProps }> = ({ build }) => {
  const { activeBeat, layout, cameraPunch } = useInterpolatedScene(build.beats);

  return (
    <AbsoluteFill>
      <StageBackdrop backdrop={activeBeat.screenStyle?.backdrop ?? "gradient"} />

      {/* Persistent single-mount clean_screen.mp4 (lockstep with camera, muted) */}
      <CleanScreenVideo
        src={build.tracks.screenSrc}
        rect={layout.screen}
        beatFrom={activeBeat.from}
        zooms={activeBeat.zooms}
        radius={activeBeat.screenStyle?.radius}
      />

      {/* Persistent single-mount clean_camera.mp4 (master audio track) */}
      <CleanCameraVideo
        src={build.tracks.cameraSrc}
        rect={layout.camera}
        punchScale={cameraPunch}
      />

      {/* Stage & overlay widgets per beat */}
      {build.beats.map((beat) => (
        <Sequence
          key={beat.id}
          from={beat.from}
          durationInFrames={beat.durationInFrames}
          layout="none"
        >
          {beat.widgets.map((w) => {
            if (!isWidgetName(w.widget)) {
              return null;
            }
            const def = widgetRegistry[w.widget];
            const Comp = def.component as React.FC<Record<string, unknown>>;

            if (w.slot === "overlay") {
              return (
                <Sequence
                  key={w.id}
                  from={w.from}
                  durationInFrames={w.durationInFrames}
                  layout="none"
                >
                  <Comp {...w.props} />
                </Sequence>
              );
            }

            if (layout.stage.opacity <= 0.01) {
              return null;
            }

            return (
              <Sequence
                key={w.id}
                from={w.from}
                durationInFrames={w.durationInFrames}
                layout="none"
              >
                <div
                  style={{
                    position: "absolute",
                    left: layout.stage.x,
                    top: layout.stage.y,
                    width: layout.stage.width,
                    height: layout.stage.height,
                    opacity: layout.stage.opacity,
                    zIndex: 20,
                  }}
                >
                  <Comp {...w.props} />
                </div>
              </Sequence>
            );
          })}
        </Sequence>
      ))}

      <Captions
        enabled={build.captions.enabled}
        style={build.captions.style}
        pages={build.captions.pages}
      />
    </AbsoluteFill>
  );
};

export const EpisodeComposition: React.FC<{ build: BuildProps }> = ({ build }) => {
  return (
    <ThemeProvider accent={build.theme.accent}>
      <EpisodeCanvas build={build} />
    </ThemeProvider>
  );
};
