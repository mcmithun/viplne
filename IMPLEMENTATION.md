# Implementation Plan

This document defines the exact **inputs**, **outputs**, **skills**, **Director YAML contract**, **folder structure**, and **phased build plan** for the v3 dual-track technical video pipeline.

---

## 1. Planned Inputs (Per Episode: `episodes/<slug>/`)

| Input | Required? | Format / How You Create It | Role in Pipeline |
|---|---|---|---|
| **Raw Dual-Track Recording** (`media/raw_dual.mkv`) | **Yes** | OBS Studio recording at **3840×1080 @ 30fps CFR** (left 1920×1080 = uncropped camera + mic audio; right 1920×1080 = uncropped screen). *(Fallback: separate time-synced `media/camera.mp4` + `media/screen.mp4`.)* | Single source of truth for both video tracks and the master audio clock. Immutable — never overwritten. |
| **Exact Commands & Links** (`assets/commands.md`) | Optional (Recommended) | Plain Markdown list of exact CLI commands, flags, URLs, or repo names used in the demo (e.g. `brew tap mostlygeek/llama-swap && brew install llama-swap`). | Prevents Whisper typos from appearing on screen. |
| **Script / Rough Notes** (`script.md`) | Optional | Bullet outline, talking points, or code snippets in `assets/`. | Content truth for cards, diagrams, and code panels. |
| **Bespoke Animation Clips** (`assets/clips/*.mp4`) | Optional | Pre-rendered 30fps MP4s created by HyperFrames skills from `build/briefs/*.md`. | Embedded directly into `scene_3` or `scene_1` by Remotion. |
| **Mouse Click Log** (`media/clicks.jsonl`) | Phase 2 | Generated automatically by a lightweight macOS click-logger during recording. | Powers automatic click-to-zoom in `scene_2`. |

---

## 2. Expected Outputs (Per Episode: `episodes/<slug>/build/`)

| Output | Produced By | What It Is & Who Uses It |
|---|---|---|
| `build/raw_transcript.json` | `vp clean` | Raw WhisperX / Whisper word-level transcript of the unedited recording. |
| `director.yaml` *(episode root)* | `vp clean` + `remotion-suggestion` + You | **The single unified human-editable plan**: `keep_segments` (cuts + speedups), `beats` (`scene_1`/`scene_2`/`scene_3`), `zoom`, `widgets`, and `wishlist`. |
| `build/clean_camera.mp4` & `build/clean_screen.mp4` | `vp cut` | Lockstep-trimmed 1920×1080 @ 30fps tracks with 25ms audio crossfades (zero drift, zero pops). |
| `build/clean_transcript.json` & `build/cut_boundaries.json` | `vp cut` | Word timestamps remapped onto the clean timeline + exact jump-cut timestamps for the AI Director to bridge. |
| `build/context.md` | `vp context` | Prompt-ready bundle combining clean transcript, `cut_boundaries`, `script.md`, `assets/`, widget catalog, and `editorial.yaml`. |
| `build/briefs/<widget-id>.md` | `vp compile` | Ready-to-run HyperFrames storyboard briefs containing exact resolution, duration, audio-synced cue seconds, and `theme.ts` colors. |
| `build/build_props.json` | `vp compile` | Machine-only resolved Remotion props (frame numbers, `elkjs` graph coordinates, zoom keyframes, caption pages). |
| `build/stills/*.png` | `vp still` | Contact sheet PNGs (one per beat/widget midpoint) for automated & human visual verification. |
| **`build/out.mp4`** | **`vp render`** | **Final 1920×1080 @ 30fps polished YouTube tutorial MP4** ready to upload (or optional color/audio polish in DaVinci Resolve). |

---

## 3. Skills Inventory & Details

All custom project skills live in `.agents/skills/` so **Antigravity, opencode, and Pi** discover them automatically from one copy.

| Skill | Location / Source | Phase | Role & Exact Behavior |
|---|---|---|---|
| **`remotion-suggestion`** *(AI Director)* | `.agents/skills/remotion-suggestion/SKILL.md` | **Phase 1** | **2-pass Visual Director:** reads `build/context.md` → **Pass 1** assigns conceptual beats (`scene_1` / `scene_2` / `scene_3`) and bridges every jump cut in `cut_boundaries.json` → **Pass 2** selects widgets from the local catalog, pulls exact commands from `assets/commands.md` (or flags `needsReview: true`), writes stateful `dataFlow` steps (`active`/`disabled`), and writes `animationClip` briefs for heavy motion → runs `vp lint`, `vp compile`, and `vp still --contact-sheet` to visually self-check. Never edits `locked: true` / `source: human` items. |
| **`remotion-best-practices`** | Installed global skill (`~/.agents/skills/remotion-best-practices/SKILL.md`) | **Phase 1** | Enforces Remotion rules (no CSS animations, `<OffthreadVideo>`, `spring()`/`interpolate()`, `calculateMetadata`, `@remotion/google-fonts`). Used whenever building or modifying `engine/` components. |
| **HyperFrames / `animated-diagrams-skill`** | External agent skill (`omkamal/animated-diagrams-skill` / HeyGen HyperFrames) | **Phase 1 (on-demand)** | Reads `episodes/<slug>/build/briefs/<id>.md` (exact cues + `theme.ts` colors + resolution) and renders bespoke HTML5/SVG + GSAP animations into `episodes/<slug>/assets/clips/<name>.mp4`. |
| **`widget-curation`** | `.agents/skills/widget-curation/SKILL.md` | **Phase 3** | Dev-time skill that pulls selected components from **remocn** (`npx shadcn@latest add @remocn/<name>` / MCP) and **remotionui** (`npx remotion-ui@latest add <name>`), restyles them to `theme.ts` tokens, wraps each with a Zod schema + `catalog.md`, registers it in `engine/src/widgets/registry.ts`, and adds it to `StyleBoard`. |

---

## 4. Unified `director.yaml` Contract

```yaml
version: 2
meta:
  title: "Running Local LLMs On-Demand with llama-swap"
  slug: llama-swap
  accent: "#7C5CFF"

capture:
  mode: dual_canvas              # dual_canvas (3840x1080) | separate_tracks
  file: media/raw_dual.mkv
  cameraSide: left               # left | right
  fps: 30

cleanup:
  padBeforeMs: 60
  padAfterMs: 80
  crossfadeMs: 25
  minSilenceMs: 600
  keep_segments:
    - { start: 0.00,  end: 13.80, speed: 1.0, reason: "intro + framing" }
    - { start: 15.20, end: 36.40, speed: 1.0, reason: "concept (cut 1.4s 'um')" }
    - { start: 36.40, end: 40.00, speed: 2.0, reason: "silent terminal install (screen active -> 2x)" }
    - { start: 40.00, end: 58.50, speed: 1.0, reason: "demo wrap-up" }

content:
  script: script.md
  assets: assets/

captions:
  enabled: false                 # opt-in
  style: pill

beats:                           # anchored to CLEAN timeline (post-keep_segments)
  - id: intro-hook
    at: { seg: 0 }
    scene: scene_3               # 100% full-screen motion; voiceover continues
    widgets:
      - widget: animationClip
        at: { seg: 0, phrase: "run local LLMs" }
        until: { seg: 1, phrase: "without restarting", edge: end }
        props:
          clip: assets/clips/intro.mp4
          status: pending
          engine: hyperframes
          brief: "Dark-tech kinetic intro showing llama-swap routing between Qwen and Flint."
          cues:
            - { id: hub_in, at: { seg: 0, phrase: "llama swap" } }
        source: llm
        rationale: "High-impact full-screen intro."

  - id: model-routing
    at: { seg: 2, phrase: "here is how it routes" }
    scene: scene_1               # Left 2/3 stage + Right 1/3 camera
    cameraPunch: 1.08            # subtle punch-in across jump cut
    widgets:
      - widget: dataFlow
        at: { seg: 2, phrase: "here is how it routes" }
        until: { seg: 4, phrase: "Flint connects", edge: end }
        props:
          title: "On-Demand Routing"
          direction: LR
          nodes:
            - { id: server, label: "llama-swap", icon: server, accent: accent }
            - { id: qwen,   label: "Qwen",       icon: cpu }
            - { id: flint,  label: "Flint",      icon: sparkles, accent: success }
          edges:
            - { id: e_qwen,  from: server, to: qwen,  label: "unloaded" }
            - { id: e_flint, from: server, to: flint, label: "active" }
          steps:
            - { at: { phrase: "first Qwen" }, states: { server: active, qwen: active, e_qwen: active } }
            - { at: { phrase: "switch to Flint" }, states: { qwen: disabled, e_qwen: disabled, flint: active, e_flint: active } }
        source: llm
        rationale: "Shows Qwen powering down while Flint connects."

  - id: terminal-demo
    at: { seg: 5, phrase: "let me show you" }
    scene: scene_2               # 92% styled screen + bottom-right PiP
    screenStyle: { backdrop: gradient, radius: 20, padding: 44 }
    zoom:
      - { at: { seg: 5, phrase: "brew install" }, target: [0.35, 0.42], scale: 1.55, hold: 4.5 }
    widgets:
      - widget: callout
        at: { seg: 5, phrase: "brew install" }
        hold: 5
        props:
          variant: command
          label: "Run in terminal"
          command: "brew tap mostlygeek/llama-swap && brew install llama-swap"
          position: bottomCenter
        source: human
        locked: true

wishlist: []
```

---

## 5. Planned Repository Structure

```text
remotion_videos/
├── AGENTS.md                         # AI agent rules
├── ARCHITECTURE.md                   # Plain-English + technical architecture
├── IMPLEMENTATION.md                 # This plan
├── STATUS.md                         # Live status tracker
├── .agents/skills/
│   ├── remotion-suggestion/          # Phase 1: AI Director skill
│   └── widget-curation/              # Phase 3: remocn/remotionui curation skill
├── engine/                           # Remotion 4.x + `vp` CLI + Vitest
│   ├── rules/editorial.yaml          # Pacing, cut-bridging, and visual rules
│   ├── src/
│   │   ├── Root.tsx                  # Episode + StyleBoard compositions
│   │   ├── theme/                    # theme.ts, fonts.ts, ThemeProvider.tsx
│   │   ├── primitives/               # Reveal.tsx, useEnterExit.ts, timing.ts
│   │   ├── layouts/                  # scene_1, scene_2 (styled frame + zoom + PiP), scene_3 + spring morphs
│   │   ├── media/                    # CleanCameraVideo, CleanScreenVideo (<OffthreadVideo>)
│   │   ├── captions/                 # Opt-in word-highlighted captions
│   │   ├── graph/                    # Stateful SVG GraphEngine (active/idle/disabled)
│   │   ├── widgets/                  # registry.ts + chapterCard, bulletSlide, dataFlow, callout, animationClip
│   │   ├── schema/                   # anchor.ts, director.ts, build.ts
│   │   └── compositions/             # Episode.tsx, StyleBoard.tsx
│   ├── cli/
│   │   ├── vp.ts                     # init, clean, cut, context, validate, lint, compile, dev, still, render
│   │   └── lib/                      # transcribe, screenMotion, lockstepCut, anchors, graphLayout, briefs, lint
│   └── tests/                        # Unit & integration tests
└── episodes/<slug>/                  # Per-episode folder (media, assets, director.yaml, build/)
```

---

## 6. Phased Roadmap

### Phase 1 — Core Dual-Track Vertical Slice (Next Build Target)
1. **Engine scaffold:** `engine/` package (Remotion 4.x, React 19, Tailwind v4, Zod v4, `elkjs`, Vitest).
2. **Cleanup & Lockstep Cut (`vp clean` + `vp cut`):**
   - Whisper/WhisperX word timestamps + silence/filler detection + FFmpeg `freezedetect` screen-motion check (protect moving screen spans via keep or 2× speed).
   - FFmpeg single-pass lockstep split & trim (`3840×1080` → `clean_camera.mp4` + `clean_screen.mp4`) with 25ms audio crossfade, remapped `clean_transcript.json`, and `cut_boundaries.json`.
3. **3-Scene Layout Engine:** `scene_1` (2/3 left + 1/3 right + camera punch-in), `scene_2` (92% styled screen frame + YAML region zoom + bottom-right PiP), `scene_3` (100% full-screen stage), with spring morphs and single-mount `<OffthreadVideo>`.
4. **Core Widgets + Theme:** `theme.ts`, `StyleBoard`, `titleCard`/`chapterCard`, `bulletSlide`, stateful `dataFlow` (`elkjs` + manual `x/y` pins + `active`/`disabled`), `callout` (`text` + `command`), `animationClip` (HyperFrames slot + `build/briefs/*.md` export), opt-in `Captions`.
5. **CLI & Skill:** Full `vp` CLI + `.agents/skills/remotion-suggestion/` (3-scene + jump-cut bridging).
6. **Verification:** Unit tests (anchors, screen-aware keep_segments, lockstep timestamp remap, elkjs layout, lint, compile), `StyleBoard` still render, and an end-to-end render on your first real OBS 3840×1080 test clip.

### Phase 2 — Rich Technical Widgets & True Click Auto-Zoom
- **Additional Technical Widgets:** `CodePanel` (compile-time Shiki syntax highlighting + line-highlight steps, loaded strictly from `assets/`), `TerminalPanel`, `LowerThird`, `ComparisonCard`, `StatCard`.
- **Automatic Click-to-Zoom:** Lightweight macOS click-logger (`vp record-hooks` → `media/clicks.jsonl`) remapped by `vp cut` to auto-generate smooth `scene_2` click zoom keyframes.
- **Visual Regression:** Golden-frame snapshot checks from `StyleBoard`.

### Phase 3 — `widget-curation` Skill (remocn / remotionui)
- Dev-time curation workflow to import components from `remocn` and `remotionui`, restyle to `theme.ts`, wrap with Zod + `catalog.md`, and register locally.
- Wishlist triage across episodes.

### Phase 4 — Interactive Web Interface, Local Model Presets & Multi-Format
- **Interactive Local Web Interface:** A clean browser UI wrapping the `vp` CLI + Remotion Player (drop in OBS recording → click **Clean** → toggle `keep_segments` visually → pick model preset → click **Direct** → edit scenes, commands, or zoom regions → click **Render MP4** — no terminal or raw YAML editing needed).
- **Configurable Local & Cloud Model Presets (`models.yaml`):** OpenAI-compatible provider config supporting local models like **Qwen ~35B via `llama-swap`** (`http://localhost:8080/v1`), Ollama, or LM Studio for `cleanup_agent` / `director_agent`, while heavy optional `scene_3` architectural/intro animations can be left as placeholders (`status: pending`) and generated later in Antigravity or added in a video editor.
- Headless batch CLI (`vp suggest <slug>`) for automated CI/batch runs.
- Vertical 9:16 shorts export from the same `director.yaml`.
- Optional DaVinci Resolve export for final color/audio polish.
