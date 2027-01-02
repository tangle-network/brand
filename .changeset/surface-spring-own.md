---
"@tangle-network/ui": patch
---

Dialogs, sheets, popovers and tooltips move on the package's own spring, and `motion` is no longer a dependency. The movement is the same. An app that used it for these surfaces only sends about 37 KB less.
