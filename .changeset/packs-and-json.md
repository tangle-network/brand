---
"@tangle-network/ui": minor
---

The file browser opens a JSON pack as a folder in its own tree, and reads JSON as a tree and JSON lines as a table. `folders` adds other kinds, `filesInside` shows the files of one pack on their own, `zipFiles` puts every file of a source in one zip, and `FileEntry.fixed` marks a file that can only be read. In a narrow panel and on a phone the list stands first until someone chooses a file; `path` or `start` still opens one at once.
