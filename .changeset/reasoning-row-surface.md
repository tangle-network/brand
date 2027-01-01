---
"@tangle-network/brand": patch
"@tangle-network/ui": patch
---

A reasoning row in a transcript now has the same fill as the tool rows around it, so in dark mode it no longer looks sunk in a side panel or a dialog. It shows a light bulb; the picture icon stands for image files only. An app with its own `[data-work-sprite]` rules must add one for `bulb`, or remove its copy and use the one in Brand; without it, the row shows a blank page icon. `--transcript-thinking-surface` still sets another colour.
