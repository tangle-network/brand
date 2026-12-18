---
"@tangle-network/brand": patch
"@tangle-network/ui": patch
---

Code surfaces share one palette. Brand adds `--code-*` colour roles (surface, edge, text, output, dim, prompt, done, selection, syntax tokens, Copy and inline code), each one light and one dark value written as `light-dark()`, so a surface follows its section's `color-scheme`. `[data-code-scheme="dark"]` and `[data-code-scheme="light"]` pin the same pairs on a subtree, because builds that polyfill `light-dark()` (Tailwind's Lightning CSS pass in Storybook) resolve it where the role is declared, not where it is painted. Existing `--syntax-*` and `--code-keyword`-style names keep their served colours.

UI adds `CommandRow` (always ink, a lilac `$` that cannot be selected or copied, wraps under its own first letter, 80px Copy chip) and `CopyChip` to primitives; `InstallRow` now renders `CommandRow`. `bindCopyButton` and `CopyButton` set `data-copy-state` (`idle`, `done`, `failed`), and `styles/presentation.css` (also `styles/code-surfaces.css`) draws "Copied" and the tick from it without a width change. `bindCommandRow` wires a server-rendered row. The package has one clipboard writer: `copyText` now uses `writeClipboard`, so a refused clipboard permission reports failure instead of retrying through `execCommand`.
