---
"@tangle-network/brand": patch
"@tangle-network/ui": patch
---

State layers, surface roles and a deeper ink, so hover, selection and overlays read on every plane.

- Brand adds `--state-hover`, `--state-selected` and `--state-pressed`: the ink at 7%, 10% and 12% in light and 6%, 8% and 10% in dark, registered as `bg-state-*`. A hover now steps 1.11 to 1.18:1 off any plane; the old light hover was the page colour (1.009:1). `--color-accent` and `--color-muted` (Tailwind and the runtime bridge) and `--ix-hover-bg` now resolve to `--state-hover`, so existing `hover:bg-accent`, `hover:bg-muted` and `--ix-hover-bg` call sites become visible without edits. The `--accent` and `--muted` channel triples are unchanged.
- Brand adds the surface roles `--surface-chrome`, `--surface-content`, `--surface-sunken` and `--surface-overlay` (`bg-surface-*`) on the existing planes.
- Brand retunes the primary ink to the strongest neutral under the 15.9:1 reading ceiling: light `#3f3f3f` to `#232323` (13.6:1 on the page, 15.7:1 on a card), canonical dark `#d7d7d7` to `#e6e6e6`. Primary against muted moves from 1.60:1 to 2.39:1 in light and 1.84:1 in dark. Secondary ink sits halfway. Field and strong borders are rebased so they keep their values.
- Brand removes `--ix-hover`, `--ix-press` and `--ix-after`: a hover no longer glows and a mouse click leaves no ring. `--ix-hover-border` is a darker neutral edge instead of the ring hue.
- UI: `ixControl`, `ixField`, `ixControlSoft` and `ixRow` use the state layers; `ixControlAfter` is an empty recipe. `ixSelected` keeps the accent for a chosen value and paints the current page and an active tab with the neutral selected layer. Outline buttons and interactive cards lay the state over their fill (`ixFillLayer`); secondary buttons are a tonal fill.
- UI: underline tabs (`TabsTrigger`, `SegmentedControl` tabs) drop the tinted box: one weight, primary ink when selected, a 3px accent bar the width of the label. `TabsList variant="underline" fill` spans the container in equal cells.
- UI: `Popover`, `ContextMenu`, menus, `Dialog` and `Sheet` paint the overlay plane with `--shadow-overlay`. Settings navigation and data-table rows select with the neutral layer, without an accent ring or bar.
- UI: `Slider` takes `scale="log"`, `marks` and `formatValue`.
