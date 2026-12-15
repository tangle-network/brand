---
"@tangle-network/ui": patch
---

Wide equations in Markdown now scroll within the text column. Tab to an overflowing formula and use the arrow keys, Home or End to read it without moving the surrounding document.

Opening a source reference now centers the selected line inside the code pane even while the surrounding dialog scales into view.

Set `showElapsed={false}` on `ThinkingIndicator` when the runtime reports a signal without a start time. Ordinary chat messages keep their elapsed timer.
