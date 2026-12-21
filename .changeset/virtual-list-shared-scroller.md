---
"@tangle-network/ui": patch
---

Let a shared scroller keep Home and End with `handleScrollerKeys={false}`. `VirtualList` now reveals the beginning of a tall row without jumping between its edges when using `targetAlign="nearest"`.
