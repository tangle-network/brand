---
"@tangle-network/brand": patch
"@tangle-network/ui": patch
---

One corner scale: tag 4px, control 8px, card 12px, dialog 16px and pill, in rem so corners grow with an app's page size. Buttons and fields without a corner of their own go from 10 to 8 pixels; a site that must stay as it was sets `--radius-control: 10px` on `:root` after `tokens.css`. `rounded-lg` goes from 10 to 12, `rounded-sm` from 6 to 4, and `--radius-cover` (20) and `--radius-sheet` (24) become 16.

`rounded-sm` is a tag, `rounded-md` a control, `rounded-lg` and `rounded-xl` a card and `rounded-2xl` a dialog. Alert dialogs are dialogs. `foundation.css` no longer sets its own corners.
