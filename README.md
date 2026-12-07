# Automated Dual-Track Technical Video Pipeline

An AI-directed, deterministic video production pipeline for technical YouTube tutorials built on **Remotion 4.x**, **FFmpeg**, **Whisper**, and **HyperFrames**.

> **Record naturally, edit automatically:** Capture camera + screen simultaneously in OBS on one shared clock, automatically strip dead silences & filler words (while preserving silent screen demos at 2× speed), and let an AI Director skill compose a 3-scene 1080p video from a single editable `director.yaml`.

## Key Features

- **Synced Dual-Track Capture (OBS):** Single side-by-side canvas (e.g. `3840×1080 @ 30fps`, camera left + screen right, or custom `cameraCrop`/`screenCrop`) — zero A/V drift, zero overlap.
- **Screen-Aware Lockstep Cleanup (`vp clean` + `vp cut`):**
  - Whisper word-level timestamps + FFmpeg `freezedetect` screen-motion check.
  - Silent + static screen → **cut**; silent + active screen (typing/terminal output) → **keep or speed up (2×)**.
  - FFmpeg trims both tracks in exact lockstep with optional EBU R128 loudness normalization (`loudnorm`), remaps timestamps, and records `cut_boundaries.json`.
- **3-Scene Dynamic Layout System (1920×1080):**
  - `scene_1`: Left 2/3 animation stage + Right 1/3 talking-head camera (with optional `cameraPunch` across jump cuts).
  - `scene_2`: 92% styled screen showcase (rounded frame, gradient backdrop, smooth region zoom) + small bottom-right PiP.
  - `scene_3`: 100% full-screen animated explainers & heavy motion (voiceover continues uninterrupted).
- **Data-Driven Widgets & Theme Presets:**
  - `titleCard` / `chapterCard`, speech-synced glowing `bulletSlide`, animated typing `terminalPanel`, stateful `dataFlow` (`elkjs` auto-layout + `active`/`disabled` transitions), `callout` (`text` + `command`), and `animationClip` (HyperFrames bridge with cue-synced `build/briefs/*.md`).
  - Named accent presets (`antigravity` blue, `claude` orange, `purple`, `emerald`, or any `#RRGGBB` hex).
- **Agent-Hosted AI Director (`.agents/skills/remotion-suggestion/`):** Works out of the box with Antigravity, opencode, Pi, and other `SKILL.md`-compatible harnesses.

## Quick Start

### Prerequisites
- Node.js 22+
- `ffmpeg` / `ffprobe` and `whisper` (`openai-whisper`) on `PATH`

### Install & Verify
```bash
cd engine
npm install
npm run lint    # TypeScript typecheck
npm test        # Vitest unit tests
```

### Produce an Episode
```bash
cd engine
npm run vp -- init my-episode
# Place OBS recording at episodes/my-episode/media/raw_dual.mkv
# (Optional) Add exact CLI commands to episodes/my-episode/assets/commands.md

npm run vp -- clean my-episode       # Whisper + screen-motion analysis -> keep_segments
npm run vp -- cut my-episode         # FFmpeg lockstep split & trim + loudnorm
npm run vp -- context my-episode     # Build episodes/my-episode/build/context.md

# Ask your coding agent to run the `remotion-suggestion` skill on `my-episode`

npm run vp -- dev my-episode         # Live preview in Remotion Studio (hot-reloads director.yaml)
npm run vp -- validate my-episode
npm run vp -- lint my-episode
npm run vp -- render my-episode      # Final 1920x1080 MP4 -> episodes/my-episode/build/out.mp4
```

## Documentation
- [ARCHITECTURE.md](ARCHITECTURE.md) — Plain-English & technical system overview
- [IMPLEMENTATION.md](IMPLEMENTATION.md) — Inputs, outputs, skills, `director.yaml` schema, and roadmap
- [SCRIPT_TEMPLATE.md](SCRIPT_TEMPLATE.md) — 8-part technical tutorial script & OBS recording checklist
- [AGENTS.md](AGENTS.md) — Operating rules for AI coding agents
- [STATUS.md](STATUS.md) — Current project status & verification log
