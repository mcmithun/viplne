# animationClip (HyperFrames / bespoke clip slot)

- **Slot:** `stage` (`scene_3` full-screen 1920x1080 or `scene_1` left 2/3 stage).
- **When to use:** Heavy kinetic intros or complex custom architectural animations to be generated via HyperFrames / Antigravity (or dropped in later).
- **How it works:** Author a clear `brief` + speech-anchored `cues` with `status: pending`. `vp compile` exports `build/briefs/<id>.md` with exact resolution, duration, cue timestamps, and `theme.ts` colors.
