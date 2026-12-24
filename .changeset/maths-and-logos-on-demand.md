---
"@tangle-network/ui": patch
---

Fetch KaTeX when a page first shows text with maths, and the product logos when a sidebar row first draws one. Both were part of every page that shows Markdown or the chat sidebar. The first maths on a page reads as TeX for a moment, and a server-rendered page keeps the TeX until it runs in the browser.
