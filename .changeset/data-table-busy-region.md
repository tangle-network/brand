---
"@tangle-network/ui": patch
---

A loading data table marks its table body `aria-busy` (the scroll region, or the ARIA table of an `as="grid"` frame) instead of the whole card, so its "Loading <label>" live region sits outside the busy subtree and a screen reader that holds a busy region's changes still announces that the read started.
