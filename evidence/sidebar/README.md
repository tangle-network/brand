# Chat titles, dates and hidden requests

The screenshots and uncut recordings use a fictional field notebook in hosted Linux Chromium. The same Single Line Storybook fixture runs against the original component at `b5a9077d` and the candidate at `66779f85`. The earlier component ignores the new option. This is shared component evidence.

| View | Open | Folded | Recording |
| --- | --- | --- | --- |
| 390 × 844 dark | [Before](before-open-390.png) · [After](after-open-390.png) | [Before](before-folded-390.png) · [After](after-folded-390.png) | [Before](before-390.webm) · [After](after-390.webm) |
| 1440 × 900 light | [Before](before-open-1440.png) · [After](after-open-1440.png) | [Before](before-folded-1440.png) · [After](after-folded-1440.png) | [Before](before-1440.webm) · [After](after-1440.webm) |
| 320 × 844 light, reduced motion | [Before](before-open-320.png) · [After](after-open-320.png) | [Before](before-folded-320.png) · [After](after-folded-320.png) | Reflow check |

In each recording, fold and reopen Recents, open the actions for the eastern ridge and dismiss the menu. The last view switches to the separate Phone Row Actions story in its default theme to check the original wrapping title.

The JSON files include the rendered bounds in CSS pixels. The original date sits inside the wrapping title, so their boxes overlap. In the candidate the date has its own column with 8px before it and 12px before the separate action. The short time takes 19.83px and the longer date takes 48.48px. The short time gives 28.66px back to the title. The pressable controls below 44px are reported for both input types. That minimum applies to the phone drawer and coarse pointers.

The original phone capture sampled the first frame after a tap, during its press animation. The candidate records the settled size. The phone uses emulated touch. The desktop flow uses the keyboard. These checks do not cover physical touch hardware or a screen reader.
