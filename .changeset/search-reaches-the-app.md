---
"@tangle-network/ui": patch
---

Typing in a list of agents, models or programs always reaches the app through `onQuery`, so an app can look for more models on its server: in `ChoicePanel` also from the search over every list, its first letter included. An empty search says that the field was cleared, or that the list opened again. A short list with a choice that only a search shows has a search field.
