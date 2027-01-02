---
"@tangle-network/ui": patch
---

Dialogs, sheets, popovers and tooltips move on the package's own spring, with the same formula as before, and `motion` is no longer a dependency. Where only these surfaces brought `motion` into an app's file, that file can be about 37 KB smaller after packing.
