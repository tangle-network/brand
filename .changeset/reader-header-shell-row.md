---
"@tangle-network/ui": patch
---

WorkReader's header is the shell's 56px row (`--shell-header-height`, border included) at every width and in both layouts, so its divider continues the rail's. It measured 67.4px in the reading layout, 53px in the workspace layout and about 49px with tabs on desktop. Meta sits inline after the title and truncates. The header uses the shell's surface (`--card`) and a full-alpha `--border` divider in both layouts. Opening a reader focuses its scroll region instead of Back, so a deep link no longer draws a focus ring on Back; a ring shows only for keyboard focus. A phone's full-width reader has no left border.
