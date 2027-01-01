---
"@tangle-network/ui": patch
---

The two-row `ChatComposer` follows the size of its words. Its lines, buttons, icons, logos and spacing were fixed for 20px words, so a host with smaller `--type-composer` text got large controls around small words. They now keep the same proportions at every size. Buttons stay at least 44px for touch and on narrow screens. At 20px only the plus moves, 5px to the left, so that it stands under the first letter.
