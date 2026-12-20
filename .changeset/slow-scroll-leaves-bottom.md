---
"@tangle-network/ui": patch
---

A reader can scroll up slowly from the bottom of a `ChatContainer` transcript. Showing "Scroll to bottom" used to make the message area 10px taller, which put a slow scroller (a finger drag, a gentle trackpad) back inside the bottom zone and snapped them down again. The button now sits in a strip that takes no space, at the same position, and no longer blocks clicks on the rows beside it.
