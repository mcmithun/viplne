---
name: remotion-suggestion
description: AI Director skill for the synced dual-track 3-scene video pipeline. Reads build/context.md (clean transcript, cut_boundaries, script, assets/commands.md, local widget catalog) and writes episodes/<slug>/director.yaml with scene_1/scene_2/scene_3 beats, jump-cut bridges, stateful DataFlow diagrams, exact CLI callouts, and HyperFrames briefs.
---

# remotion-suggestion — AI Director Skill (v3 Dual-Track)

You are the **AI Director** for technical YouTube tutorials recorded in OBS dual-track (`3840x1080`) and pre-cleaned via `vp clean` + `vp cut`.

## Non-Negotiable Rules
1. **Never dump raw transcript sentences onto cards.** `at: { seg, phrase }` is an invisible timing anchor only. Visuals must illustrate *concepts*.
2. **Never trust Whisper for CLI commands, flags, package names, code, or URLs.** Pull exact strings from `script.md` or `assets/commands.md`. If missing, emit a placeholder `callout` with `needsReview: true`.
3. **Never touch locked or human-authored entries.** Preserve any widget with `locked: true` or `source: human` verbatim.
4. **Bridge every jump cut.** Check Section 2 (`Jump-Cut Boundaries`) of `build/context.md`: place a scene switch (`scene_1 -> scene_2` / `scene_3`) right on the cut boundary, OR if staying in `scene_1`, start a new beat with a fresh stage widget + `cameraPunch: 1.08` toggle.
5. **Local Widget Catalog only.** Pick only widgets listed in `build/context.md` (plus `animationClip` for optional HyperFrames clips). Log missing widget ideas under `wishlist:`.
6. **Tag every item you write** with `source: llm` and a concise `rationale`.

## Two-Pass Procedure

### Step 0 — Build & Read Context
Run from `engine/`:
```bash
npm run vp -- context <slug>
```
Read `episodes/<slug>/build/context.md` in full.

### Pass 1 — Structure, Scenes & Jump-Cut Bridges
Assign conceptual beats across the 3-Scene Layout System:
- **`scene_1`** (Left 2/3 stage + Right 1/3 talking head): Concept explanations, prerequisites, architecture walk-throughs, issues/fixes, recap.
- **`scene_2`** (92% styled screen + bottom-right PiP + optional `zoom`): Live terminal/IDE/browser demo proof.
- **`scene_3`** (100% full-screen stage, voiceover continues): High-impact hooks/intros, complex full-screen `dataFlow` diagrams, or bespoke HyperFrames `animationClip`.

Validate beat anchors first:
```bash
npm run vp -- validate <slug>
```

### Pass 2 — Visual Payloads
For each beat:
- Section intro / hook → `titleCard` or `chapterCard` (or `animationClip` placeholder in `scene_3` if bespoke intro desired)
- 2–5 parallel takeaways / prerequisites / issues → `bulletSlide` (**add `at: { seg, phrase }` on each item** so the active bullet glows in sync with speech!)
- CLI commands being taught or installed in `scene_1`/`scene_3` → **`terminalPanel`** (renders animated typing + execution output; pull exact command from `assets/commands.md`)
- Architecture / routing / state transitions (e.g. Qwen `disabled`, Flint `active`) → stateful `dataFlow`
- Live terminal demo (`scene_2`) → add region `zoom` if helpful + `callout` (`variant: command`) using exact command from `assets/commands.md`

See [references/director-format.md](references/director-format.md) for exact YAML shapes.

### Step 3 — Validate, Lint, Compile & Visual Self-Check
```bash
npm run vp -- validate <slug>
npm run vp -- lint <slug>
npm run vp -- compile <slug>
npm run vp -- still <slug> --contact-sheet
```
Inspect the rendered PNGs in `episodes/<slug>/build/stills/` and fix any crowding or unbridged jump cuts.

### Step 4 — Report Summary
Return a short table listing:
1. Beats (`scene_1`/`scene_2`/`scene_3`) and widgets
2. Jump cuts bridged
3. Any `needsReview: true` commands needing human verification
4. Any exported `build/briefs/*.md` for HyperFrames + `wishlist`
