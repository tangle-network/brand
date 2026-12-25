---
"@tangle-network/ui": patch
---

A zip opens as a folder in the file browser. Its list of files comes first, and each file is unpacked when someone opens it. Paths stay inside the folder, a locked or oversized file is not unpacked, and `zipFolder` can be left out with the `folders` prop.
