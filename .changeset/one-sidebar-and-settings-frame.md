---
"@tangle-network/ui": patch
"@tangle-network/brand": patch
---

The chat sidebar has one text size, one column for icons and faces, 44px places and no scrollbar: a list that goes on under the edge fades into it. Opening and folding it moves only its edge. `ChatSidebar` takes `mark`, which stands on the button that opens a folded sidebar, and `framed`, which lays the page on the sidebar's plane as one rounded sheet. New `SettingsPage`, `SettingsPanel` and `SettingsLink` draw an app's settings as one column of soft panels, with a page for each subject.
