# Technical Tutorial Recording & Script Guide (`SCRIPT_TEMPLATE.md`)

Use this structure when preparing and recording a technical YouTube tutorial for the dual-track pipeline.
You do **not** need to memorize a word-for-word script — bullet points + your exact commands are enough so you sound natural on camera while giving the AI Director clean structure.

---

## 1. The 8-Part Technical Tutorial Structure

| # | Section | Target Time (for ~6–10 min video) | Best Scene (AI Director) | Purpose |
|---|---|---|---|---|
| **1** | **Hook** | `0:00 – 0:25` | `scene_3` (intro clip) or `scene_1` | Show the payoff/end result immediately and state why the viewer should care. |
| **2** | **Problem Explanation** | `0:25 – 1:15` | `scene_1` (`bulletSlide`) | Explain the real pain point / limitation today so the solution feels earned. |
| **3** | **Solution Overview** | `1:15 – 2:15` | `scene_1` or `scene_3` (`dataFlow`) | High-level mental model of what fixes the problem (e.g., proxy/routing diagram). |
| **4** | **Prerequisites** | `2:15 – 2:45` | `scene_1` (`bulletSlide` checklist) | Exact OS, hardware/VRAM, tools, accounts, or versions needed before starting. |
| **5** | **Technical Details / Architecture** | `2:45 – 4:00` | `scene_1` or `scene_3` (stateful `dataFlow` / optional Antigravity clip) | Explain *how* it works under the hood (ports, configs, state changes, model swapping). |
| **6** | **Hands-On Execution** | `4:00 – 6:30` | `scene_2` (styled screen + zoom + exact `callout` command bar) | Live install, config, and run. Keep terminal/IDE readable; exact commands come from `assets/commands.md`. |
| **7** | **Issues, Fixes & Workarounds** | `6:30 – 8:00` | `scene_2` + `scene_1` (`callout` / `bulletSlide`) | Show real errors you actually hit (port conflict, VRAM OOM, config flag) and how to fix them. This builds huge viewer trust. |
| **8** | **Recap & Proper Ending** | `8:00 – 8:45` | `scene_1` (recap card) | 3 crisp takeaways, when to use/not use this approach, and a clean call to action (links in description, next video). |

---

## 2. Quick OBS Recording Checklist (Before Pressing Record)

- **Canvas:** `3840×1080 @ 30fps` (left `1920×1080` = uncropped camera + mic audio; right `1920×1080` = uncropped screen). No borders, no overlays.
- **Speak naturally:** Don't stop recording when you say `"um"` or stumble — just pause ~1 second and repeat the sentence cleanly. `vp clean` removes the stumble and `remotion-suggestion` hides the cut.
- **Screen demos:** It's completely fine to be silent while a command runs or installs — our screen-aware cleanup detects screen motion and **keeps or speeds up (2×)** that span instead of cutting it.
- **Optional verbal cue for yourself:** Saying natural transitions like *"Let me show you in the terminal..."* or *"Here is how it works under the hood..."* helps the AI Director switch scenes at the exact right moment.

---

## 3. Reusable Blank Template (Copy to `episodes/<slug>/script.md`)

```markdown
# Episode Title: <Working Title>

## 1. Hook (0:00–0:25)
- End result / promise:
- Optional custom intro clip? (yes / leave blank for later)

## 2. Problem Explanation
- What is painful/broken right now:
  - Point 1:
  - Point 2:

## 3. Solution Overview
- Core tool / approach:
- 1-sentence mental model:

## 4. Prerequisites
- OS / Hardware:
- Required tools:

## 5. Technical Details / Architecture
- Key components & how they connect (used for DataFlow diagram):
  - Node A -> Node B (what happens / state transitions):
- Config file or key parameters:

## 6. Hands-On Execution (Screen Demo)
- Step 1 (Install): see `assets/commands.md`
- Step 2 (Configure):
- Step 3 (Run & verify):

## 7. Issues, Fixes & Workarounds
- Issue 1: <error/symptom> -> Fix: <exact fix>
- Issue 2: <error/symptom> -> Workaround: <exact workaround>

## 8. Recap & Ending
- 3 key takeaways:
  1.
  2.
  3.
- Next video / CTA:
```

---

## 4. Complete Filled-In Sample (`llama-swap` On-Demand Local LLMs)

### `script.md`
```markdown
# Episode Title: Run Multiple Local LLMs On-Demand Without VRAM Crashes (llama-swap)

## 1. Hook (0:00–0:25)
- Show switching seamlessly from Qwen to Flint on a single local endpoint without manually killing or restarting llama.cpp servers.
- Optional intro clip: leave `scene_3` placeholder (`status: pending`) to fill later in Antigravity if needed.

## 2. Problem Explanation
- Running multiple local models simultaneously eats all VRAM / unified memory.
- Manually stopping one llama-server and launching another breaks IDE tools (opencode, Cline, Open WebUI) that expect one fixed URL.

## 3. Solution Overview
- `llama-swap` sits as a lightweight OpenAI-compatible proxy in front of `llama-server`.
- When a request asks for `Qwen`, it starts Qwen. When a request asks for `Flint`, it cleanly shuts down Qwen, frees VRAM, and spins up Flint automatically.

## 4. Prerequisites
- Apple Silicon Mac (24GB+ RAM recommended) or Linux with GPU
- Homebrew installed
- `llama.cpp` installed + at least 2 GGUF models downloaded (e.g. Qwen & Flint)

## 5. Technical Details / Architecture
- Diagram flow (for stateful `dataFlow`):
  - Client / Agent -> `llama-swap` proxy (`localhost:8080`)
  - Step 1: Request for `Qwen` -> `Qwen` node active + glowing link
  - Step 2: Request for `Flint` -> `Qwen` node dims (`disabled` / OFFLINE), `Flint` node lights up (`active`) + link connected
- Config lives in `config.yaml` mapping model aliases to `llama-server` CLI flags.

## 6. Hands-On Execution (Screen Demo)
- Step 1: Install `llama-swap` via Homebrew (show exact command overlay over terminal).
- Step 2: Walk through `config.yaml` (models, `cmd`, `ttl` auto-unload timeout).
- Step 3: Start `llama-swap`, send a Qwen request, then send a Flint request and watch logs swap models cleanly.

## 7. Issues, Fixes & Workarounds
- Issue 1: Port `8080` already in use -> Fix: pass `-listen :8090` flag.
- Issue 2: First token latency when cold-swapping a 35B model -> Workaround: set `ttl: 300` so the active model stays warm for 5 minutes between prompts, and use `--flash-attn` + KV cache quantization.

## 8. Recap & Ending
- Takeaways:
  1. One local OpenAI endpoint for every agent harness (opencode, Pi, WebUI).
  2. Automatic VRAM cleanup — never manually restart servers again.
  3. Easy YAML config with per-model flags and idle `ttl`.
- CTA: Config template linked in description; next video covers wiring this into an automated video pipeline.
```

### Matching `assets/commands.md` (Exact Strings — Never Guessed by Whisper)
```markdown
# Exact CLI Commands & URLs

- Install llama-swap (Homebrew):
  `brew tap mostlygeek/llama-swap && brew install llama-swap`

- Run llama-swap with custom port:
  `llama-swap -config config.yaml -listen :8090`

- Quick curl test (switch to Flint):
  `curl http://localhost:8090/v1/chat/completions -H "Content-Type: application/json" -d '{"model":"flint","messages":[{"role":"user","content":"hello"}]}'`

- Repo URL:
  `https://github.com/mostlygeek/llama-swap`
```
