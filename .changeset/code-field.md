---
"@tangle-network/ui": patch
---

Add `CodeField`: a short code (default 8 symbols in two groups of four) drawn as cells over one real input with one-time-code autocomplete. Typing or pasting "wdjb mjht", "WDJB-MJHT" or "wdjbmjht" fills every cell; symbols outside the alphabet (no 0, 1, I or O) are dropped; the last cell calls `onComplete`. `busy` dims the cells and shows a spinner.
