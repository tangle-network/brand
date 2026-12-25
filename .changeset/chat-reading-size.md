---
"@tangle-network/brand": patch
"@tangle-network/ui": patch
---

A chat reads at 16px instead of 18. Set `--transcript-font-size` to keep another size.

Disco sets its own size for chat, but its play report still reads the shared one. To keep the report as it is, add `--transcript-font-size: var(--font-size-lg);` to `.play-report` when Disco takes this version.
