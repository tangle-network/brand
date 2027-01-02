---
"@tangle-network/ui": patch
---

The layout rules for a replayed terminal exist once instead of twice, and code and styles that nothing could reach are gone: an unused expandable block, a test-only merge helper and seven classes that no component writes (`qs-run-id`, `qs-stamp`, `qs-clock`, `qs-run-steps`, `mk-small`, `live-demo-panel` and `live-demo-note`). Nothing changes on screen.
