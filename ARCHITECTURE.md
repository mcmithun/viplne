# Architecture Overview (Plain-English + Technical Spec)

## 1. Plain-English Overview (No Coding Jargon Required)

Think of this system like a **film studio with 4 specialists** working in sequence. You only do **Step 1 (record naturally)** and **Step 4 (quick review)** — the tools and AI handle the rest.

| Specialist | Tool Used | What It Does (In Plain English) |
|---|---|---|
| **1. Camera & Screen Recorder** | **OBS** (3840×1080 wide) | Records your face (left half) and your computer screen (right half) inside **one single video file** at the exact same time. Because both are in one frame, your voice and screen can **never drift out of sync**. |
| **2. Rough-Cut Editor** | **WhisperX + FFmpeg** (`vp clean` & `vp cut`) | Listens to your audio, finds every `"um"`, `"uh"`, false start, and dead silence. Crucially, it **checks your screen too**: if you are silent while typing or waiting for a terminal command to finish, it **keeps or speeds up (2×)** that part instead of deleting it! Then it trims both face and screen together smoothly. |
| **3. AI Visual Director** | **Antigravity Skill** (`remotion-suggestion`) | Reads the cleaned transcript and your notes/commands, then writes one readable plan file (**`director.yaml`**). It decides when to show your face + slides (`scene_1`), when to show your screen (`scene_2`), when to go full-screen animated diagram (`scene_3`), and hides jump cuts by switching views right on the cut. |
| **4. Motion & Video Renderer** | **Remotion + HyperFrames** | **Remotion** is a programmable video engine (built with web components) that assembles the whole 1080p video: moving your camera smoothly between side-panel and PiP, showing clean cards, terminal commands, and stateful diagrams. **HyperFrames** is a specialist animator (using web graphics/GSAP) for heavy full-screen intros or complex custom diagrams, which drop straight into Remotion automatically. |

### Why Web Tech (TypeScript / HTML / SVG) for Video?
You don't need to write TypeScript or HTML yourself — the AI agent writes and maintains the engine, while **you only read/edit plain `director.yaml`** (and preview visually in Remotion Studio). We use Remotion & HyperFrames under the hood because AI agents are far better at generating crisp, crisp-text vector graphics, diagrams, and exact layouts in code than traditional video editors or AI video generators.

---

## 2. End-to-End System Flow

```mermaid
flowchart LR
    OBS["1. OBS Capture\n3840x1080 @ 30fps\n(Left=Camera, Right=Screen)"]
    OBS --> CLEAN["2. vp clean\nWhisperX + VAD + Screen Motion Check\nProposes keep_segments (cut vs 2x speed)"]
    CLEAN --> YAML1["director.yaml\n(human reviews keep_segments)"]
    YAML1 --> CUT["3. vp cut (FFmpeg)\nLockstep split + trim + 25ms crossfade"]
    CUT --> TRACKS["build/clean_camera.mp4\nbuild/clean_screen.mp4\n(exact same frame count)"]
    CUT --> TIMING["build/clean_transcript.json\nbuild/cut_boundaries.json"]
    TIMING --> CTX["4. vp context\nPacks transcript, cut_boundaries,\nassets/commands.md, catalog, rules"]
    CTX --> DIR["5. AI Director Skill\n(remotion-suggestion)\nAssigns scene_1/2/3, bridges cuts,\nadds widgets & HyperFrames briefs"]
    DIR --> YAML2["director.yaml\n(unified final plan)"]
    YAML2 --> COMP["6. vp validate + lint + compile"]
    COMP --> BP["build/build_props.json"]
    COMP --> BRIEFS["build/briefs/*.md\n(exact cues + theme colors)"]
    BRIEFS -.optional bespoke clips.-> HF["HyperFrames Skill\n-> assets/clips/*.mp4"]
    HF --> BP
    BP --> PREV["7. Visual Preview\nRemotion Studio (vp dev)\n& Contact Sheet (vp still)"]
    BP --> FINAL["8. Final Render (vp render)\n1920x1080 @ 30fps MP4"]
```

---

## 3. The 3-Scene Dynamic Layout System (1920×1080)

All three scenes are composed in post by Remotion from the clean uncropped tracks, with smooth spring transitions between them:

| Scene | Layout Geometry | Camera | Best Used For |
|---|---|---|---|
| **`scene_1`** *(Concept & Explanation)* | **Left 2/3** (1216×984) open animation stage + **Right 1/3** (580×984) talking-head camera | Visible (right side, optional subtle `1.0 → 1.08` punch-in across jump cuts) | Explaining ideas with overview cards, bullet points, exact CLI command bars, code panels, stateful DataFlow diagrams, repo highlights. |
| **`scene_2`** *(Screen Showcase)* | **90–95%** styled screen recording (rounded corners, custom gradient backdrop, drop shadow, smooth region zoom) | Small **bottom-right PiP** (340×212, rounded + accent border) | Live terminal/IDE demos, hands-on proof, walkthroughs, plus floating exact CLI `callout` bars. |
| **`scene_3`** *(Full-Screen Theory & Heavy Motion)* | **100%** full-screen canvas (1920×1080) | Hidden (voiceover audio continues uninterrupted) | Heavy HyperFrames intros, complex full-screen flow graphs, pathway animations, charts, chapter dividers. |

---

## 4. Key Engineering Safeguards

1. **Screen-Aware Silence Cleanup (Solves the "Cut My Demo" Problem):**
   - Audio silence alone is **never** enough to cut.
   - `vp clean` runs FFmpeg `freezedetect` / scene-diff on the screen half:
     - *Silent + static screen* → **Cut**
     - *Silent + moving screen (typing/terminal output)* → **Keep** (or **Speed up 2×–4×** with muted audio)
     - *"Um" / "uh" / false starts* → **Cut** (with `60ms` pre-pad, `80ms` post-pad, `25ms` audio crossfade)
2. **Physical Lockstep Pre-Cut (`vp cut`):**
   - Applying `keep_segments` once via FFmpeg produces `clean_camera.mp4` and `clean_screen.mp4` with identical frame counts.
   - Remotion mounts **one** `<OffthreadVideo>` per track — eliminating A/V drift, audio clicks, and slow Studio scrubbing.
3. **Invisible Jump-Cut Bridging:**
   - `vp cut` outputs `cut_boundaries.json` (every cut timestamp in the clean timeline).
   - The AI Director places a scene change (`scene_1 → scene_2` or `scene_3`) right on the cut boundary, or swaps a left-stage card + subtle camera punch-in if staying in `scene_1`.
4. **Exact Commands & Code Guardrail:**
   - Whisper frequently mangles CLI flags and tool names (e.g. `"brew install lamma.CPP"` instead of `brew tap mostlygeek/llama-swap && brew install llama-swap`).
   - Exact commands live in `assets/commands.md` or human-locked `callout` widgets (`locked: true`, `source: human`). Unverified commands are flagged `needsReview: true` and surfaced by `vp lint`.
5. **Seamless Remotion + HyperFrames Bridge:**
   - When a beat uses `animationClip` (`status: pending`), `vp compile` exports `build/briefs/<id>.md` with exact resolution (`1920×1080` for `scene_3` or `1216×984` for `scene_1`), 30fps, audio-synced cue timestamps, and `theme.ts` colors.
   - Until the HyperFrames MP4 is generated into `assets/clips/`, Remotion displays a clean blueprint placeholder so previewing never breaks.
