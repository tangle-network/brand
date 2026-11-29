---
"@tangle-network/ui": patch
---

A data table that reads its rows says so: `loading` on `DataTable` or `DataTableFrame` marks the card busy, announces "Loading <label>" in one live region and sweeps a line along its top edge, keeping the title and header in place. With no rows yet, `DataTable` draws skeleton rows (`loadingRows`, 5 by default) where each value will sit, numbers at the end and labelled when rows stack on a phone, instead of its empty state; rows already drawn stay readable while they are read again. `DataTableLoading` gives a frame's native or `as="grid"` rows the same skeleton. Reduced motion stills the bars and the line.
