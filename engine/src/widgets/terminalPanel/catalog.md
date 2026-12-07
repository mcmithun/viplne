# terminalPanel (animated CLI typing & execution)

- **Slot:** `stage` (`scene_1`, `scene_3`).
- **When to use:** Whenever the speaker explains or teaches a CLI command (e.g., `brew tap mostlygeek/llama-swap && brew install llama-swap`, `llama-swap -config config.yaml -listen :8090`, `curl ...`). Renders a macOS terminal window with character-by-character typing animation and execution output lines.
- **Guardrail:** Pull exact commands ONLY from `assets/commands.md` or `script.md` — never guess from Whisper.
