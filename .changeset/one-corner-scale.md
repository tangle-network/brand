---
"@tangle-network/brand": patch
"@tangle-network/ui": patch
---

One corner scale: tag 4px, control 8px, card 12px, dialog 16px and pill, in px so a corner is the same in every app. Buttons and fields without a corner of their own go from 10 to 8 pixels; they read `--radius-control`. `rounded-lg` goes from 10 to 12, `rounded-sm` from 6 to 4, and `--radius-cover` (20) and `--radius-sheet` (24) become 16. A site that must stay as it was sets the old numbers on `:root` after `tokens.css`: `--radius-control: 10px; --radius-sm: 6px; --radius-md: 8px; --radius-lg: 10px; --radius-cover: 20px`.

`rounded-sm` is a tag, `rounded-md` a control, `rounded-lg` and `rounded-xl` a card and `rounded-2xl` a dialog. Alert dialogs are dialogs, and so are the message box's panels on a phone (28 before). `foundation.css` no longer sets its own corners.
