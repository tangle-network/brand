---
"@tangle-network/ui": patch
---

An answer in `ChatMessage` fills the column its container sets, and so do its tables and tool calls. A person's bubble still stops at 85%. The message sets no line length of its own, so give the transcript a column, such as the `max-w-3xl` in `ChatContainer`. Every Tangle app that uses it already has one, from 480 to 896 px.
