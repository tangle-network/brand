---
"@tangle-network/ui": minor
---

`FileBrowser` can show only the changes (`show="changes"`), for a page that already has its own place for files. A source on a live disk sets `recalls: false`, so only the points it can read are offered. A comparison that failed says so instead of "Nothing has changed.", and a commit refreshes the open diffs.
