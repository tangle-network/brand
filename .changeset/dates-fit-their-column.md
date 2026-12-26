---
"@tangle-network/ui": patch
---

A date, a long number or a bold heading in a table file is no longer cut while the table has room. Columns are measured with the letters the table draws, and free width goes to columns that would be cut first, then to all of them, so the table fills its width and a last column of amounts stands at the right edge.
