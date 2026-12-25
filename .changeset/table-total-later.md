---
"@tangle-network/ui": patch
---

`ServerDataTable` takes `total={null}` while the count is still being read. The rows show at once as "1–25", Next works as long as the page is full, and "of 1,204" joins later without moving anything. A page past the end says so and leads back.
