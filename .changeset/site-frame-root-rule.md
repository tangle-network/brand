---
"@tangle-network/ui": patch
---

The shared header's stylesheet no longer has an `html:has()` rule, which made every page that loads it without the header restyle the whole document on each DOM change. A page that links to its own sections sets `scroll-padding-top: var(--site-header-height)` on its `html`.
