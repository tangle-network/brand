# Surfaces and interaction states

Shared principles and craft/runtime acceptance live in the [design bible](design-bible.md). This document owns the implementation contract.

A page reads as a hierarchy only when each plane steps off the one it sits on, and every interactive thing answers the pointer the same way.
Owners are in the [package boundary](brand-guidelines.md#package-boundary); the primitives apply these values through `lib/interaction.ts`.
A product uses the primitives; it never paints a plane or a hover by hand.

## The ladder

Each level has a token. A card is one level; what it contains is the next.

| Level | Token | Paints |
| --- | --- | --- |
| page | `--hsl-background` | the canvas |
| sidebar | `--sidebar-background` | the rail |
| card | `--hsl-card` | `Card`, `bg-card` |
| raised | `--hsl-raised` | a card or `bg-card` box inside a card |
| raised-2 | `--hsl-raised-2` | a card inside that |
| popover | `--hsl-popover` | `SelectContent` and the default overlay plane. See the [shared menu roles](#chat-shell) for menus and popovers. |
| well | `--well-page`, `--well-card`, `--well-raised`, `--well-raised-2`, `--well-overlay` | opaque recessed surfaces on each level and in a dialog or popover |
| field | `--field-fill`, `--field-edge`, `--field-placeholder` | translucent fill, hairline and placeholder ink |
| well border | `--field-border` | opaque fallback for wells |
| hairline | `--hsl-border` | every divider, card edge and table rule; `--border-subtle` and `--border-default` are its older names |

Elevation tokens: `--shadow-card` (level 1), `--shadow-raised` (nested), `--shadow-well` (inset, fields) and `--edge-highlight` (a 1px top highlight on dark planes; transparent in light).

### Surface roles

An app shell names four roles, so a page can say what a plane is for rather than which level it is. Each role is a ladder level; `bg-surface-*` paints it.

| Role | Token | Level | Paints |
| --- | --- | --- | --- |
| chrome | `--surface-chrome` | page | the rail and the backdrop around the working panel |
| content | `--surface-content` | card | the one working panel; lists sit on it directly, without nested cards |
| sunken | `--surface-sunken` | well in a card | fields at rest, the composer, code, chips (the name is historical: in dark this sits one plane above the card) |
| overlay | `--surface-overlay` | popover, with `--shadow-overlay` and a hairline | menus, popovers, dialogs and sheets |

An overlay needs a boundary against the page. Check the [recipe on the actual primitive](#which-helper-each-primitive-takes), including the shadow on a light overlay.

### Chat shell

The [palette template](../packages/brand/scripts/palette-template.css) defines roles for the chat shell and the shared menus and popovers. They resolve through `light-dark()`. Check the enclosing `color-scheme` in the working pane **and** in a portalled menu. Read the computed paint from [tokens.css](../packages/brand/src/styles/tokens.css). The [menu recipes](../packages/ui/src/lib/interaction.ts) also apply outside chat.

| Place | Rest | Change to inspect |
| --- | --- | --- |
| Surround | `--chat-page` and `--chat-rail` share one plane. | `--chat-panel` separates the transcript. A hover in the rail uses `--chat-row-hover`. |
| Draft | `--chat-field` steps off the panel. | `--chat-control-hover` distinguishes a control under the pointer. |
| Menu | `--chat-popover` and `--chat-shadow` lift the menu over the field. | Check `--chat-menu-hover` beside `--chat-menu-nested`. Both resolve to the same shade in dark mode, so keep a visible group boundary or a label. |
| Current chat | `--chat-row-selected` keeps the row visible after the pointer leaves. | `--chat-gold` picks out the current label and mark. `--chat-focus` follows the keyboard independently. |

Use [`ChatSidebarRow`](component-anatomy.md#sidebar-row) for this last case. A trailing activity mark or Reply may also use chat gold. Its shape and accessible name carry the meaning. Keep the ordinary status tones for a product outcome such as an error.

**Check the light selection before reuse.** In the [initial chat palette](https://github.com/tangle-network/brand/blob/766795855142441419bc8f94d922e9addc027c23/packages/brand/src/styles/tokens.css#L740-L766), gold on the dark selected row measures 7.32:1. On the light rail the same role measures 4.71:1 at rest, 4.31:1 over hover and 3.89:1 over selection. The last two are below the 4.5:1 floor for the 15px title or 13px Reply. Check the computed foreground against the nearest opaque fill in all three states. Resolve the light ink in the shared palette or row recipe before extending this treatment. For comparison, `--chat-secondary` on the light selected fill measures 7.26:1. A product override would leave every other consumer with the same problem.

### Surface context

`Card` renders `data-slot="card"`. One brand rule in `tokens.css`, keyed only on that attribute, re-declares two context variables for everything inside a card:

- `--card` becomes `--hsl-raised` one level in and `--hsl-raised-2` two levels in, so a nested `Card` or `bg-card` box steps without a prop.
- `--well` becomes `--well-card`, then `--well-raised`, then `--well-raised-2`, so an opaque well changes with the card behind it.

In dark mode the page is darkest. A card is lighter, a well on the card is lighter again, and a popover is the lightest plane. An opaque well moves one step up this ladder. On the top plane, three cards deep or inside a dialog, it moves one step down. Both dim and muted ink keep 4.5:1 contrast on these opaque wells.

A dialog, alert dialog or popover (`role="dialog"` or `"alertdialog"`) re-declares `--well` as `--well-overlay` for everything inside it. That rule sits before the card rules, so a card inside a dialog still sets its own well.

Fields and segmented tracks layer foreground ink over the actual panel. `--field-fill` uses 6% ink in light mode and 7% in dark mode. `ixField` adds `--field-edge` over that wash. `--field-placeholder` uses muted ink to keep placeholder text legible. A chosen segment takes the popover plane.

`Toolbar` sets `--field-surface` to lift filters onto the card surface. Hospitality and older Brand styles use their contextual `--well`, `--field-border` and dim placeholder ink.

### Values

The canonical spine (`:root`, `.dark`, `.light`, `data-theme="dark"`, `"light"` and `"tangle-dark"`) takes its raised levels from its own planes. Raised uses `--hsl-secondary` and raised-2 uses `--hsl-popover`. The table gives [lightness targets](../packages/brand/src/styles/surface-ladder.test.ts) in OKLCH L × 100. Read the exact colours from [tokens.css](../packages/brand/src/styles/tokens.css) in the active theme.

| Level | Light | Dark |
| --- | ---: | ---: |
| page | 94.9 | 15.0 |
| card | 100 + shadow | 21.7 |
| raised | 95.2 | 26.6 + top highlight |
| raised-2, popover | 100 | 31.6 |
| well on page / in card | 100 / 94.9 | 21.7 (the card) / 26.6 (raised) |
| well in raised / raised-2 | 100 / 94.9 | 31.6 (the popover) / 26.6 (raised) |
| well in a dialog or popover | 100 | 26.6 (raised) |
| hairline | 83.5 | 34.1 |

Hospitality tunes its own ladder:

| Level | Light | Dark |
| --- | ---: | ---: |
| page | 91.6 `#dee6dc` | 16.9 `#0d100e` |
| sidebar | 96.9 `#f2f6f1` | 21.6 `#171b17` |
| card | 100 `#ffffff` + shadow | 31.1 `#2d322e` (1.46:1 on the page) |
| raised | 95.6 `#edf2ec` | 37.9 `#3e443f` + top highlight |
| raised-2 | 100 `#ffffff` | 43.9 `#4e544f` |
| popover | 100 `#ffffff` + shadow | 42.0 `#494f4a` |
| well on page / in card | 100 / 94.9 `#ebf0e9` | 12.4 `#050705` / 12.4 |
| well in raised / raised-2 | 100 / 94.9 | 22.1 `#181c18` / 22.1 |
| hairline | 85.0 `#c9d0c7` | 42.0 `#494f4a` |
| field border | 60.0 `#798479` | 64.0 `#868f87` |

Rules: every adjacent pair is at least 4.4 L apart (a card or field within 3 of its parent reads as flat); a dark well sits one plane above what holds it and never above the popover, and on the top plane one plane below; field borders clear 3:1 against the card (WCAG 1.4.11). The named dark themes follow the same order from their own planes. Hospitality keeps its tuned, deeper wells (above) until that ladder is retuned.

Until December 2026 dark wells sat deeper than the page (`--well-page` was the page mixed 30% toward black, `#040307` under a `#0b0a13` page), so a field was the darkest thing on a dark screen.
Inks follow the planes: Hospitality's dark accent text (`#b2dbc2`) and dark destructive red (`0 80% 88%`) are lighter than the canonical ones so selected text on a tint and error text on the popover keep 4.5:1.
The other named themes keep a flat ladder until each is tuned: raised levels paint `--hsl-card` and a field in a nested card takes the well of a field in a card. The test lists every named theme with its own planes, so a new one cannot inherit the spine's indigo raised planes by accident.

### Ink

Titles and body take the primary ink; the muted ink is for metadata only. Hierarchy comes from ink and weight, not from shrinking text.
Ink is not a separate grey: every tier takes the theme's own hue at OKLCH chroma 0.01, so text, planes and lines read as one neutral family and the accent alone signals interaction. A hue-0 grey ink beside the tinted planes read as a third neutral.
`palette.mjs` solves the ladder on every plane of a theme: primary is the strongest ink at or under the 15.9:1 reading ceiling (and never weaker than the 9:1 floor it replaced), muted and dim sit just over the 4.5:1 floor a 1.2:1 tier apart, and secondary sits halfway between primary and muted as a ratio.

| Ink | Light | on page / card | Dark | on overlay / page |
| --- | --- | ---: | --- | ---: |
| primary `--hsl-foreground` | `#212227` | 13.7 / 15.9 | `#e7e6ee` | 10.5 / 15.9 |
| secondary `--text-secondary` | `#3f4147` | 8.8 / 10.2 | `#c7c7ce` | 7.7 / 11.7 |
| muted `--hsl-muted-foreground` | `#5c5d64` | 5.6 / 6.6 | `#aaaab1` | 5.6 / 8.5 |
| dim `--text-dim` | `#696b71` | 4.6 / 5.3 | `#99999f` | 4.6 / 6.9 |

Primary against muted is 2.42:1 in light and 1.86:1 in dark (both were 1.60:1 when primary was `#3f3f3f` and `#d7d7d7`). Dim is for disabled text and placeholders on opaque wells. On a hovered or selected row, metadata takes the muted ink.

## State layers

Hover, press and selected are layers of the ink, not surface colours, so each is one step off whichever plane it lands on: the page, a card, the rail or a popover. A hover that equals the plane under it is a defect.

| State | Token | Light | Dark | Utility |
| --- | --- | ---: | ---: | --- |
| hover | `--state-hover` | ink at 7% | ink at 6% | `bg-state-hover` |
| selected (navigation, rows) | `--state-selected` | ink at 10% | ink at 8% | `bg-state-selected` |
| press | `--state-pressed` | ink at 12% | ink at 10% | `bg-state-pressed` |
| chosen value | `--ix-sel-bg`, accent text | ring hue at 13% | ring hue at 18% | `ixSelected` on `aria-pressed`, `aria-checked`, `data-state=on` |
| bordered control hover | `--ix-hover-border` | the field border 35% toward the ink | same | `ixControl`, `ixField` |
| keyboard focus | `--focus-border`, `--focus-halo` | unchanged | unchanged | `focusRing`, `focusField` |

Measured on the canonical spine, a hover steps 1.11 to 1.18:1 off every plane (4.2 or more OKLCH L) and selected 1.16 to 1.24:1; muted ink keeps 4.5:1 on every hovered or selected plane (4.55 on the dark popover), which `surface-ladder.test.ts` holds. Before these layers the light hover was the page colour: 1.009:1 on the page.

- In general navigation the current page and open row take `--state-selected` and primary ink. Use the accent for a chosen value, primary action, focus, links in prose and live status. The [chat shell](#chat-shell) owns its current-row ink and fill.
- A ring is drawn only for keyboard focus. A mouse click leaves none, and a hover never glows; `ixControlAfter` is kept as an empty recipe for existing imports.
- `bg-accent` and `bg-muted` paint states in shadcn-shaped code, so Brand's Tailwind registration and runtime bridge map `--color-accent` and `--color-muted` to `--state-hover`. The `--accent` and `--muted` channel triples keep the solid plane, so `hsl(var(--muted) / .5)` still works. A Tailwind preset that maps `accent` or `muted` itself (Agent App's) keeps the old solid until it maps them to `var(--state-hover)`.
- `--ix-hover-bg` is `--state-hover`; code that painted a hover with it is neutral now.

### Tabs

An underline tab strip is one rule. Every label keeps one weight (semibold); the selected label is the primary ink over a 3px accent bar the width of the label, the others are muted ink, and a hover lays `--state-hover` on the cell. There is no tinted box. `TabsList variant="underline" fill` spans the container in equal cells, as a feed's tabs do.

### Which helper each primitive takes

| Primitive | Helper |
| --- | --- |
| `Button` default, destructive, destructive-outline, sandbox | `ixControl` with the fill's own hover |
| `Button` outline | `ixControl` plus the state layer over its card fill |
| `Button` secondary | a `--state-hover` fill, `--state-selected` on hover |
| `Button` ghost, link, bare | `ixControlSoft` (the state layer) |
| `Button` with `aria-pressed` | `ixControl` + `ixSelected` (a chosen value) |
| `Input`, `Textarea` | `ixField` + focusField's `:focus` border and halo |
| `focusFieldWithin` (search wrapper, composer) | `ixField` + its has-focus ring; the inner bare field stays transparent |
| `SelectTrigger` | `ixField`; open keeps the well and the hover border |
| `SelectItem` and `SelectContent` | `ixRow` for an item and `choiceSurface` on the popover plane |
| Dropdown and context menu items, checkboxes, radio items and submenu triggers | `menuRow`, `menuIndicator` for the trailing mark and `menuShortcut` for the key hint |
| `DropdownMenuContent` and `ContextMenuContent` | `menuSurface` uses `chatMenuSurface`. A submenu also takes `subMenuPosition` to stay on screen. |
| `PopoverContent` | `chatMenuSurface` for `--chat-popover`, `--chat-ink`, `--chat-shadow` and the shared 16px radius |
| `Card` | `data-slot="card"` + `--edge-highlight`, `--shadow-card`; `hover` or `interactive` adds `ixControl` |
| `CardDescription` | `line-clamp-2` as a guard; short copy is the fix |
| `SegmentedControl` row | well track; items `ixControlSoft` with a raised thumb and accent text for the chosen value |
| `SegmentedControl` tabs, `TabsTrigger` underline | `ixTabUnderline` on the trigger, `ixTabBar` on the label |
| `TabsTrigger` default | a raised thumb on the track |
| `TabsTrigger` pills | `ixControlSoft` + `ixSelected` |
| `Slider` | `scale="log"` and `marks` for ranges that span orders of magnitude (a budget of $1 to $100) |

General product lists use `ixRow` + `ixSelected`. Use `aria-current="page"` on the current destination. For chat history use the [shared row](../packages/ui/src/chat/chat-sidebar.tsx).
Use the installed-package presentation fixture and `tests/visual/control-accessibility.spec.mjs` to check control geometry, focus and interaction.

## Status

`StatusPill` tones map to `--surface-{tone}-{bg,text,border}`. Hospitality retunes the success, warning, danger and neutral triples for its planes; the meaning is the same everywhere.

| State | Tone | Label |
| --- | --- | --- |
| Connected | `success` | "Connected" |
| Not connected, not set up, unavailable | `neutral` | "Not connected", "Not available" |
| Error, failed, disconnected by provider | `danger` | "Error", "Failed" |
| Pending, connecting, needs approval, incomplete | `warning` | "Pending", "Needs setup" |
| Running work | `running` / `info` | canonical blue |

Amber means pending only: "Not connected" and "Not available" are never `warning`.
Hospitality light fills sit at L 91–93 (at least 7 under the white card) and dark fills at L 37–38 (about 6 over the card), each with text at 5:1 or better, so a status box never reads as a flat card.
