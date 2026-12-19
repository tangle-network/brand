---
"@tangle-network/brand": patch
"@tangle-network/ui": patch
---

One neutral family: ink takes the theme's hue, dark fields sit lighter than what holds them, and the long-form paper is for reading only.

- Brand: every ink tier (primary, secondary, muted, dim, and the light inverse surface) takes the theme's own hue at OKLCH chroma 0.01 instead of a hue-0 grey, so text, planes and lines read as one family. Canonical light primary `#232323` becomes `#212227`, muted `#5d5d5d` becomes `#5c5d64`; canonical dark primary `#e6e6e6` becomes `#e7e6ee`, muted `#ababab` becomes `#aaaab1`. Every contrast floor the solver holds is unchanged.
- Brand: in dark a field sits one plane above what holds it, so the page is darkest, a card lighter, a field lighter again and a popover lightest. `--well-page` was the page mixed 30% toward black (`#040307` under a `#0b0a13` page); it is now the card plane, `--well-card` the raised plane and `--well-raised` the popover plane. On the top plane (`--well-raised-2`, and the new `--well-overlay` that a `role="dialog"` or `"alertdialog"` sets as `--well`) a field takes one plane down. Named dark themes follow the same order; Hospitality keeps its tuned ladder. Light fields are unchanged. Intelligence now reads `--text-muted` and `--text-dim` from its own planes (the canonical dim fell to 4.2:1 on its lighter popover).
- Brand README: the long-form paper (`--longform-paper`) is for long-form reading only, never an app's conversation surface.
- UI: the `SegmentedControl` row thumb takes the popover plane so it still steps off its well. `marketing.css` keeps recorded windows and command boxes recessed through its own `--mk-well`.
- UI: a "Foundations/Surface ladder" story shows a conversation with its composer, a card of fields under an open menu, a dialog of fields and reading text.
