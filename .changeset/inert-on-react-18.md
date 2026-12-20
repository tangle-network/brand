---
"@tangle-network/ui": patch
---

Apps on React 18 get the same blocked areas as apps on React 19. React 18 ignored the way these components marked an area as inert, so a disabled `ChatComposer` left a custom editor, attach menu and action buttons usable, the page behind an open phone sidebar stayed reachable by keyboard, and the marketing example editor kept its collapsed rows on screen. Nothing changes on React 19.
