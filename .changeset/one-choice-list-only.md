---
"@tangle-network/ui": major
---

One panel, one list and one thinking line choose who answers. The older parts are removed. Use these from `@tangle-network/ui/chat` in their place:

- `ComposerControls`, with `ComposerControlsProps`, `ComposerHarnessPickerProps`, `ComposerEffort`, `composerEffortLabels` and its `effort`, `effortPicker`, `settingsSummary` and `estimate`: `ChoicePanel`. Pass `agent`, `model` and `program` as `{ value, groups, onChange }`, and `thinking` with its `stops`.
- `ComposerAgentTiles`: the `agent` and `onNewAgent` of `ChoicePanel`. For a page's own list of agents, `ChoiceList kind="agent"`. Inside `ChatComposer`, `SegmentedControl` from `@tangle-network/ui/primitives` shows a few of them at once.
- `ComposerModelPicker` and `ComposerChoicePicker`, with their props types: `ChoiceField`. It has no `appearance`: it is always a field, and `trigger` takes your own button. `olderModels` is one more entry of `groups`. The order is yours: sort what cannot be used last.
- `ThinkingPicker`: `ThinkingLine`, with the same props. `ThinkingPickerProps` is now `ThinkingLineProps`. A model without thinking levels shows no line, where the picker wrote a sentence.
- `footer` of a list: a group's `label`, `unit` and `action` say how its models are paid, and an entry with `onOpen` opens your own form or page.

The classes that only those parts used are gone from `styles/presentation.css`: `tc-settings`, `tc-tile`, `tc-agents`, `tc-new`, `tc-model`, `tc-fader`, `tc-stops`, `tc-stop-labels`, `tc-single-stop`, `tc-moved` and `tc-choices-foot`.
