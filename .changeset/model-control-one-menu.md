---
"@tangle-network/ui": minor
---

The composer's model control is one menu. Closed, it shows the agent's picture, the model's full name, the thinking level in a quiet colour and one chevron beside them; in a narrow composer it drops the maker's prefix ("Fable 5.2") and draws the level as a small meter instead of cutting the name. Open, it holds the agents, a model search, the models grouped by maker with the runner in each row, then Runs on and Thinking. Runs on opens in place with its own search and an "N of M available" count. On a phone the menu is a bottom sheet with a title and a 44 px close button. `ComposerChoice.runner` names the runner shown in a model's row, and `shortModelName` is exported.
