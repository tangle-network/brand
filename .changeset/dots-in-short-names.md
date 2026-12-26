---
"@tangle-network/ui": patch
---

`FileName` is exported from `@tangle-network/ui/files`: a file's name in whatever room it has, in any type. It cuts whole letters, always shows dots where some are missing, keeps the end that tells two files apart, and gives up the folder first. Tabs and the file browser use it.
