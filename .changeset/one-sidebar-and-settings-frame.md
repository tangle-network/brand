---
"@tangle-network/ui": patch
"@tangle-network/brand": patch
---

`ChatSidebar` takes `framed`: Disco's sidebar, with the page as one rounded sheet on its plane. It has one text size, one column for icons and faces, no edge line and no scrollbar, and a list that goes on under the edge fades into it. Folding it moves only its edge, and `mark` stands on the button that opens it again. An app that leaves `framed` out looks as before. New `SettingsPage`, `SettingsPanel` and `SettingsLink` draw an app's settings as one column of soft panels, with a page for each subject.
