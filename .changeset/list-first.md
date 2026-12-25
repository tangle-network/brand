---
"@tangle-network/ui": patch
---

In a narrow panel and on a phone the file browser shows the list first, until someone chooses a file. `path` or `start` still opens one at once, and `onOpen` hears only files that were chosen or read.
