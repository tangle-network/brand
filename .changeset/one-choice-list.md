---
"@tangle-network/ui": patch
---

A model and a coding agent are chosen from one list, with room for more: each row is a large logo, the name over whether it can be used, and the price. What can be used comes first. `ComposerModelPicker` and the new `ComposerChoicePicker` take groups, loading, failed and no-match states, a footer, a form field's look and the product's own button; `ChoiceList` is the list alone. Older models follow under their makers instead of in a second menu.

`ChatComposer` takes `twoRows`: the words use the whole width, the controls under them are larger, and the button for who answers joins the logos of the agent, the model's maker and the coding agent. Without it the composer stays as it was.
