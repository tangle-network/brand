---
"@tangle-network/ui": patch
---

`FileBrowserTree` and `FileBrowser` take `marks`, which says in the whole tree which files were added, changed or deleted and how many a folder holds, and `names`, which calls a folder by a name of its own while its path stays reachable.
