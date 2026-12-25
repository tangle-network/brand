---
"@tangle-network/ui": patch
---

A `ComputerFrame` that waits for a person is no longer amber. Pass `app` and it takes that app's colour, with the app's logo and a raised hand on its tab. Without an app, or with a red one or one that has no colour, it is grey. `PaneSwitcher` marks a waiting pane with the hand, and so does the hand-over card in a chat. `--pc-needs` and `--pc-on-needs` are gone.
