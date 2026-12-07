# Project Status

**Last updated:** 2026-12-07
**Current stage:** Phase 1 (v3 Dual-Track 3-Scene Vertical Slice) — **Implemented & Verified**

---

## Completed
- **Documentation locked:** [AGENTS.md](AGENTS.md), [ARCHITECTURE.md](ARCHITECTURE.md), [IMPLEMENTATION.md](IMPLEMENTATION.md), [SCRIPT_TEMPLATE.md](SCRIPT_TEMPLATE.md), [STATUS.md](STATUS.md).
- **Engine (`engine/`) implemented (v3):**
  - Schemas: `anchor.ts`, `director.ts` (`version: 2`, `keep_segments`, `scene_1/2/3`, `zoom`, `cameraPunch`), `build.ts`.
  - 3-Scene Layout Compositor: `scene_1` (left 2/3 stage + right 1/3 camera + jump-cut punch-in), `scene_2` (92% styled screen frame + spring region zoom + bottom-right PiP), `scene_3` (100% full-screen stage, voiceover continues) with single-mount `<OffthreadVideo>` per track.
  - Widgets: `titleCard` / `chapterCard`, `bulletSlide`, stateful `dataFlow` (`elkjs` + manual pins + `active`/`idle`/`disabled` states), `callout` (`text` + `command`), `animationClip` (HyperFrames slot + cue brief exporter), opt-in `Captions`, `StyleBoard`.
  - Full `vp` CLI (`init`, `clean`, `cut`, `context`, `validate`, `lint`, `compile`, `dev`, `still`, `render`) including **screen-aware silence cleanup** (FFmpeg `freezedetect` preserves active silent screen spans at 2× speed) and **FFmpeg lockstep dual-track split & trim**.
- **AI Director Skill:** `.agents/skills/remotion-suggestion/SKILL.md` + references (compatible with Antigravity, opencode, Pi).

## Verification Log
- `npm run lint` (`tsc --noEmit`): **PASS** (0 errors)
- `npm test` (`vitest run`): **PASS** (4 test files, 8/8 tests — anchors, screen-aware cleanup, lockstep timestamp remap, elkjs graph layout)
- End-to-end 3840×1080 dual-track smoke test (`episodes/smoke/`):
  - `vp cut smoke`: **PASS** (`clean_camera.mp4` = 489 frames, `clean_screen.mp4` = 489 frames — 0ms drift)
  - `vp context`, `vp validate`, `vp lint`, `vp compile`: **PASS** (0 errors, 0 warnings)
  - `vp still smoke --contact-sheet`: **PASS** (all 3 scenes — `scene_3`, `scene_1`, `scene_2` — rendered and visually inspected)

## Next Immediate Step
- Record your first real **OBS 3840×1080 @ 30fps** clip (left = camera, right = screen) following [SCRIPT_TEMPLATE.md](SCRIPT_TEMPLATE.md).
- Run `vp init <slug>` → `vp clean <slug>` → `vp cut <slug>` → `remotion-suggestion` → `vp dev <slug>` → `vp render <slug>`.
