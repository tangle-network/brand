---
"@tangle-network/brand": patch
"@tangle-network/ui": patch
---

One primary button and one terminal palette.

- `buttonVariants({ variant: "sandbox" })` now renders the same classes as `default`, so every primary button on sandbox.tangle.tools matches the rest of the family. The `sandbox` name stays as an alias and goes at the next major.
- Brand adds the terminal's roles beside the code surfaces: `--terminal-background`, `--terminal-foreground`, `--terminal-cursor`, `--terminal-cursor-accent`, `--terminal-selection` and the 16 ANSI colours (`--terminal-red`, `--terminal-bright-red` and so on), with the values the run stage already drew, so nothing changes on screen. `terminalPalette` (from `@tangle-network/brand`) carries them resolved for canvas renderers.
- ui exports `terminalTheme`, the one xterm theme, from `primitives`, `marketing` and `story`. TerminalStage and RunTimeline pass it to TerminalReplay; `INK_THEME` is now an alias of it and goes at the next major. TerminalReplay always draws on its box's ground.
