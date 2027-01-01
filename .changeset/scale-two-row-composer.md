---
"@tangle-network/ui": patch
---

The two-row `ChatComposer` follows the size of its words. Its lines, buttons, icons, logos and spacing were fixed for 20px words, so a host with smaller `--type-composer` text got large controls around small words. They now keep the same proportions at every size. Buttons stay at least 44px for touch and on narrow screens. At 20px only the plus moves, 5px to the left, so that it stands under the first letter.

A host's own `editor` in the two-row composer now has the same padding as the plain field: 10px at the sides and none above or below with 20px words. That box is 12px lower than before.
