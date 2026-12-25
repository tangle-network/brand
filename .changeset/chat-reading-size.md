---
"@tangle-network/brand": patch
"@tangle-network/ui": patch
---

A chat reads at 16px instead of 18. Set `--transcript-font-size` to keep another size.

Disco sets its own size for its chat, but its play report and play transcripts read the shared one. To keep them as they are, add `body { --transcript-font-size: var(--font-size-lg); }` to Disco's styles when it takes this version. Its chat page still sets its own size.
