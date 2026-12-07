# bulletSlide

- **Slot:** `stage` (`scene_1`, `scene_3`).
- **When to use:** Narration enumerates 2–5 parallel technical points, prerequisites, issues/fixes, or recap takeaways.
- **Speech-Synced Highlighting:** Add an optional `at: { seg, phrase }` anchor on each item so that bullet glows & highlights automatically at the exact moment the speaker mentions it!
- **When NOT to use:** Architectures/state changes (use `dataFlow`), CLI commands (use `terminalPanel`), or raw transcript dumps.
- **Rule:** Max 5 items, max ~10 words per bullet title.
