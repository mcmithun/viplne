# callout (overlay)

- **Slot:** `overlay` (`scene_1`, `scene_2`, `scene_3`).
- **When to use:**
  - `variant: "command"`: Show an **exact** CLI command (e.g. `brew tap mostlygeek/llama-swap && brew install llama-swap`) over `scene_2` screen showcase or `scene_1`. **NEVER** guess from Whisper — pull from `assets/commands.md` or set `needsReview: true`.
  - `variant: "text"`: Short warning, workaround note, or repo URL.
- **When NOT to use:** Long paragraphs or repeating spoken text word-for-word.
