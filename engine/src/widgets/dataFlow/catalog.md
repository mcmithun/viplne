# dataFlow (stateful DataFlow & Flowchart)

- **Slot:** `stage` (`scene_1`, `scene_3`).
- **When to use:** Narration explains an architecture, routing logic, or stateful transition (e.g., server connects to Qwen, then Qwen powers down `disabled` while Flint becomes `active`).
- **How to author:** Supply `nodes`, `edges`, and `steps` anchored to speech with `reveal` or `states: { id: "active" | "idle" | "disabled" | "hidden" }`. Omit `x`/`y` for `elkjs` auto-layout; pin `x`/`y` only as manual fallback.
