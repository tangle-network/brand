---
"@tangle-network/ui": patch
---

`ChatComposer` takes a `variant` (`chat`, `post`, `command` or `reply`) that sets its placeholder and its labelled send button, plus `context` for a line above the text, `disabled`, and `error` for a message inside the composer. Apps can use the one composer for posts, commands and replies. `ComposerAttachMenu` takes `label`.

Three defaults change for a host that uses the built-in text area. Files alone no longer enable Send: pass `canSend` once they are ready. `canSend` cannot enable Send when there is no text, file, `attachments` or custom `editor`. When `attachments` is passed it draws the whole file row, so `files` chips are not drawn beside it.
