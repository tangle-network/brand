---
"@tangle-network/brand": patch
"@tangle-network/ui": patch
---

One header and footer for every Tangle site. `@tangle-network/ui/site-frame` holds `SiteNav`, `SiteFooter`, the company's own destinations (`tangleSite`) and `bindSiteNav` for pages that ship the markup without React; its styles are `@tangle-network/ui/styles/site-frame.css`, which `marketing.css` includes. They follow the tangle.tools design, on light and dark pages; `data-ground="light"` or `"dark"` beside `data-theme="website"` gives a page the same white or near-black ground. The nav takes `menus`, `tools` and `account`. Existing props keep working. Brand adds `TangleWordmark`, the official logo as one drawing.
