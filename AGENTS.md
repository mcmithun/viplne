# AGENTS.md — Operating Guide for AI Coding Agents

This file governs all AI coding agents working in this repository (Antigravity, opencode, Pi, Claude Code, Codex).

## Project Goal

An automated, effortless **"record naturally, edit automatically"** video production pipeline for technical YouTube tutorials:
- **Capture:** Simultaneous dual-track OBS recording on one shared clock (primary: single **3840×1080 @ 30fps** double-wide file — camera left 1920×1080, screen right 1920×1080; fallback: separate time-synced `camera.mp4` + `screen.mp4`). No layouts, borders, or overlays baked into OBS.
- **Screen-Aware Lockstep Cleanup:** Transcribe with word-level timestamps (WhisperX / Whisper + VAD), detect silences, `"um"`/`"uh"` fillers, and false starts, AND check screen motion on the screen track:
  - Silence + static screen → **cut**
  - Silence + active screen (typing/scrolling/terminal output) → **keep or speed up (2×–4×)**
  - Trim both camera and screen in **exact lockstep** via FFmpeg into clean tracks + remapped timestamps + `cut_boundaries.json`.
- **3-Scene Dynamic Layout System (Composed in Post):**
  - `scene_1` (Concept & Explanation): Right 1/3 talking-head camera + Left 2/3 animation stage (overview cards, exact CLI commands, code snippets, stateful DataFlow diagrams, repo highlights).
  - `scene_2` (Screen Showcase): 90–95% styled screen recording (rounded corners, gradient/custom backdrop, shadow, smooth region zoom) + small bottom-right talking-head PiP.
  - `scene_3` (Full-Screen Theory & Heavy Motion): 100% full-screen animated explainer (camera hidden, voiceover continues) for flow graphs, pathway animations, charts, and heavy HyperFrames intros.
- **Hybrid Rendering:** **Remotion** owns the 3-scene layout compositing, spring transitions, persistent audio, and repeatable data-driven widgets. **HyperFrames** (HTML5/CSS/GSAP) generates heavy one-off intros and complex full-screen theory clips (`assets/clips/*.mp4`), embedded seamlessly inside Remotion.

---

## Skills in This Repository

Project skills live under `.agents/skills/` (shared discovery root for Antigravity, opencode, and Pi):
1. **`remotion-suggestion`** (`.agents/skills/remotion-suggestion/SKILL.md`) — AI Director skill. Reads `build/context.md` (clean transcript, `cut_boundaries`, `assets/`, local widget catalog, `editorial.yaml`) and writes `director.yaml` (scenes, cut bridges, widgets, HyperFrames briefs).
2. **`widget-curation`** (Phase 3, `.agents/skills/widget-curation/SKILL.md`) — Dev-time skill to vendor selected `remocn` / `remotionui` components, restyle them to `theme.ts` tokens, wrap with Zod schemas, and register them locally.
3. **External / Ecosystem Skills (invoked on demand, never hardcoded at runtime):**
   - `remotion-best-practices` — Remotion coding & rendering standards.
   - HyperFrames / `omkamal/animated-diagrams-skill` — Generates bespoke `scene_3` / `scene_1` MP4 clips from `build/briefs/*.md`.

---

## Non-Negotiable Rules

1. **Never hardcode episode content in Remotion components.** All episode timing, scenes, and copy live in `episodes/<slug>/director.yaml` → compiled deterministically to `build/build_props.json`.
2. **Never dump raw transcript sentences onto cards.** Phrase anchors (`at: { seg, phrase }`) are invisible timing pointers only. Visuals must illustrate *concepts*, not repeat spoken text.
3. **Never trust Whisper for CLI commands, flags, package names, code, or URLs.** Pull exact strings from `script.md` or `assets/` (e.g. `assets/commands.md`). If a command is spoken but missing from `assets/`, emit `needsReview: true` — never guess.
4. **Never overwrite human-locked items.** Any entry with `locked: true` or `source: human` in `director.yaml` must be preserved verbatim.
5. **Lockstep Pre-Cut Only (No 40-Slice Virtual Trimming).** Always apply `keep_segments` via FFmpeg into `build/clean_camera.mp4` + `build/clean_screen.mp4` (with 25ms audio crossfades) so Remotion mounts **one** `<OffthreadVideo>` per track with zero A/V drift and zero audio pops.
6. **Protect Screen Action During Silence Cleanup.** Never auto-cut a silent span where the screen track has active motion (typing, terminal output, clicks); keep or speed-up instead.
7. **Bridge Jump Cuts.** At every timestamp in `cut_boundaries.json`, the AI Director should mask the edit by switching scenes (`scene_1 → scene_2` / `scene_3`) or swapping a left-stage card + subtle camera punch-in (`1.0 → 1.08`).
8. **Remotion Motion Standards.** Never use CSS transitions, CSS `@keyframes`, or Tailwind `animate-*` classes. Drive all motion with `useCurrentFrame()`, `spring()`, and `interpolate()` using `theme.ts` tokens.
9. **Local Widget Registry Only.** `remotion-suggestion` may only pick widgets registered in `engine/src/widgets/registry.ts` (plus `animationClip` for HyperFrames briefs). Log missing widget ideas in `wishlist:`.

---

## Key Project Docs

- [ARCHITECTURE.md](ARCHITECTURE.md) — Plain-English & technical system overview
- [IMPLEMENTATION.md](IMPLEMENTATION.md) — Inputs, outputs, skills, `director.yaml` schema, and phased build plan
- [SCRIPT_TEMPLATE.md](SCRIPT_TEMPLATE.md) — 8-part technical tutorial script & OBS recording guide
- [STATUS.md](STATUS.md) — Current workspace state and next milestones
