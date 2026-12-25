---
"@tangle-network/brand": patch
---

The corner scale is set once, on `:root`, so one line on `:root` after `tokens.css` keeps a site's old corners. In 1.31.42 that line also had to name the theme: `:root, [data-theme="website"], .dark { --radius-control: 10px; --radius-sm: 6px; --radius-md: 8px; --radius-lg: 10px; --radius-cover: 20px; }`. A drawing that must stay exactly as it was also keeps its `--transcript-font-size`. No corner changes.
