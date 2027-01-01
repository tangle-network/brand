---
"@tangle-network/ui": patch
---

A note the app writes into a chat (`TextPart.synthetic`) no longer starts with the words "Application note", on screen or in a screen reader. It is still a note with a dashed border, outside every speaker's bubble. Code that finds these notes by that name should use `role="note"` or `[data-synthetic-text]`.
