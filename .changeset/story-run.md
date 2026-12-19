---
"@tangle-network/ui": patch
---

Add the multi-agent run pieces to `@tangle-network/ui/story`: `RunFanout` (the task wired to each agent), `AgentRunCard`, `TerminalStage` (the big terminal that follows the run), `RunTimeline`, `RunOutcomes` (what each agent did) and `RunBoard`, which puts them on one clock. Styles: `@tangle-network/ui/styles/story-run.css`. `TerminalReplay` takes a `theme` for its colours.
