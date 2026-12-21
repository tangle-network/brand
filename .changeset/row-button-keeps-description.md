---
"@tangle-network/ui": patch
---

A chat row drawn as a button keeps its state, last words and time in its description when the host also gives it an `aria-describedby`: the host's description comes first and the row's follows, as it already did for link rows.
