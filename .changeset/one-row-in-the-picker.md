---
"@tangle-network/ui": minor
---

The composer's settings use one row for the model and the agent: the same 24px logo, the same 15px text, the same menu. Logos with their own background have rounded corners.

`ComposerControls` takes `modes`: ways of working one agent has beside its thinking levels. A mode of another agent names that agent, and choosing it changes the agent's row, which lights once. Both menus take a `note` that heads the list, such as "Another agent starts a new chat", and `harness` takes a `lockReason`. An agent list of more than eight has a search. `runsOnPicker` still works and is deprecated.

What an app that already uses the composer will notice:

- Text in the settings, the menus and the agent tiles is 15px instead of 13px. An app that sets its own size on `.tc-control`, `.tc-model` or `.tc-model small` should drop that rule, or its rows and tiles will differ.
- Codex's `ProductMark` is now the one-colour knot and follows the text colour. It was a picture with a white margin.
- The agent menu's accessible name is "Agents". It was "Harnesses".
- The agent row shows the agent's name alone. It said "Runs on" first. The button's accessible name still starts with "Runs on".
