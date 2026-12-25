---
"@tangle-network/ui": patch
---

`DataTable` and `ServerDataTable` take `group`: a heading row above each group's rows, with values such as its total under their columns. Given the group's full `count`, the heading says when a page shows only part of it. A `surface="none"` table inside an opened row now lines up with the table around it, and a stacked row keeps its toggle beside its title.
