---
"@tangle-network/brand": patch
---

Add `styles/foundation.css`, an opt-in surface ladder for apps on dark: every well, field, segmented track, outline button and `bg-accent`/`bg-muted` hover is a 7% wash of the text colour over its parent, so it sits lighter than whatever holds it on dark and darker on light (6%); a card inside a dialog rises above the dialog. It also maps brand's font-size steps onto one ramp of roles with a 15px floor (`--type-*`), and adds a spacing and inset scale, icon sizes tied to the control scale, and context gradients with a glow (`--context-*`, `.tangle-context-ring`). Disco is the first consumer.
