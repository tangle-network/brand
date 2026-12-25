---
"@tangle-network/ui": patch
---

Recognise Zoom, Typeform and Zapier at small sizes. Zoom and Typeform use their official square icons in place of a tiny word, and Zoom now shows on a dark page. Zapier's only icon is its name, so `IntegrationMark` shows a "Z" on Zapier's orange below 40px, and the full logo above. The letter needs `styles/presentation.css`.
