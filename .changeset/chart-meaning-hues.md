---
"@tangle-network/brand": minor
---

Chart tokens that carry one meaning each: `--chart-focus` and `--chart-focus-tint` (the subject of a figure), `--chart-pass` (verified), `--chart-caution` (not first, not shown, prior art) and `--chart-fail` (refused, bounced). Each is a `light-dark()` pair validated with the dataviz validator against its card (dark `#191826`, light `#ffffff`): lightness band, chroma floor, colour-blind separation (worst 9.7 dark, 9.8 light) and normal-vision floor (17.2, 17.4) all pass. The resolved hex values are in `palettes.*` as `chartFocus`, `chartFocusTint`, `chartPass`, `chartCaution` and `chartFail`, so figure renderers that cannot read CSS (the Disco present-media kit) read them from Brand instead of keeping a second palette.
