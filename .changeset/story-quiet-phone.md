---
"@tangle-network/ui": patch
---

Story components for the next site: TerminalStage and RunBoard take `clock` and `sandbox` to leave the running clock and
the sandbox id out of the header, and a phone draws terminal text at 12 px or more and scrolls sideways under a fade.
AgentRunCard and RunFanout take `clock` and a run's `result`. RunOutcomes takes a `measure` that leads the row and its badge.
CodeRunPanel draws the prompt as the terminal's first line in a fixed box, opens the editor at `focusLine`, tints the lines
that change on a switch, can `autoAdvance` to the next agent when a clip ends, gives the terminal more of the width, and keeps
12 px text on a phone. AgentProductsGrid has a `compact` card (the page filling in as the run works, then one line) that
keeps two columns on a phone. PriceDay sweeps its day in about two seconds with every total in place. CapBill takes `plain`
for the bill alone in cents, and stacks "Charged past the cap" over its figure.
