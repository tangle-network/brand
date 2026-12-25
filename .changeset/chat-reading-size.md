---
"@tangle-network/brand": patch
"@tangle-network/ui": patch
---

A chat reads at 16px instead of 18. Only an app that wants to keep 18px needs a line in its styles: `body { --transcript-font-size: var(--font-size-lg); }`.
