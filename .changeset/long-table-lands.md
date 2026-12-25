---
"@tangle-network/ui": patch
---

A search in a long table always lands on the row it found. When the row was found just as the table finished counting, the list could land a few hundred rows away. Someone who scrolls or searches while a long text file is still being counted is no longer moved to a line they asked for earlier.
