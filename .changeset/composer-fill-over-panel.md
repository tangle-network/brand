---
"@tangle-network/brand": patch
"@tangle-network/ui": patch
---

The chat composer paints its fill over the panel it sits on. An app that loads `@tangle-network/brand/styles/foundation.css` gets a dark composer that stands out from the chat panel and keeps its ring; before, the two were almost the same colour. Foundation no longer styles `[data-testid="composer-card"]`. An app that added its own fill for this can remove it.
