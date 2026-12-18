# Surfaces and interaction states

Shared principles and craft/runtime acceptance live in the [design bible](design-bible.md). This document owns the implementation contract.

A page reads as a hierarchy only when each plane steps off the one it sits on, and every interactive thing answers the pointer the same way.
Brand owns the ladder and the state palette (`tokens.css`, `named-themes.css`); `@tangle-network/ui` owns the primitives that apply them (`lib/interaction.ts`).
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
| popover | `--hsl-popover` | `SelectContent`, `DropdownMenuContent` (a portal never takes the card level) |
| well | `--well-page`, `--well-card`, `--well-raised`, `--well-raised-2` | a field's fill on each level |
| field border | `--field-border` | a field's hairline, at least 3:1 against the card |
| hairline | `--hsl-border` | every divider, card edge and table rule; `--border-subtle` and `--border-default` are its older names |

Elevation tokens: `--shadow-card` (level 1), `--shadow-raised` (nested), `--shadow-well` (inset, fields) and `--edge-highlight` (a 1px top highlight on dark planes; transparent in light).

### Surface roles

An app shell names four roles, so a page can say what a plane is for rather than which level it is. Each role is a ladder level; `bg-surface-*` paints it.

| Role | Token | Level | Paints |
| --- | --- | --- | --- |
| chrome | `--surface-chrome` | page | the rail and the backdrop around the working panel |
| content | `--surface-content` | card | the one working panel; lists sit on it directly, without nested cards |
| sunken | `--surface-sunken` | well in a card | fields at rest, the composer, code, chips |
| overlay | `--surface-overlay` | popover, with `--shadow-overlay` and a hairline | menus, popovers, dialogs and sheets |

An overlay never takes the page colour: `Popover`, `ContextMenu`, `SelectContent`, `DropdownMenuContent`, `Dialog` and `Sheet` paint `bg-popover` with `--shadow-overlay`.

### Surface context

`Card` renders `data-slot="card"`. One brand rule in `tokens.css`, keyed only on that attribute, re-declares two context variables for everything inside a card:

- `--card` becomes `--hsl-raised` one level in and `--hsl-raised-2` two levels in, so a nested `Card` or `bg-card` box steps without a prop.
- `--well` becomes `--well-card`, then `--well-raised`, then `--well-raised-2`, so a field is never the colour of its parent: in light it is the opposite step from its parent, in dark it always sits deeper.

Fields read `--well` through `ixField`. `Toolbar` still sets `--field-surface` to lift its filters onto the card surface.

### Values

The canonical spine (`:root`, `.dark`, `.light`, `data-theme="dark"`, `"light"` and `"tangle-dark"`) takes its raised levels from its own planes: raised is L3 (`--hsl-secondary`) and raised-2 is L4 (`--hsl-popover`). OKLCH L x100, gated in `surface-ladder.test.ts`:

| Level | Light | Dark |
| --- | ---: | ---: |
| page | 94.9 `#eceef3` | 15.0 `#0a0a14` |
| card | 100 `#ffffff` + shadow | 21.7 `#191826` |
| raised | 95.2 `#edeff4` | 26.6 `#252237` + top highlight |
| raised-2, popover | 100 `#ffffff` | 31.6 `#312e47` |
| well on page / in card | 100 / 94.9 | 10.2 (page + 30% black) / 10.2 |
| well in raised / raised-2 | 100 / 94.9 | 21.7 (the card) / 21.7 |
| hairline | 83.5 `#c8c7d6` | 34.1 `#37364a` (1.5:1 on the card) |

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

Rules: every adjacent pair is at least 4.4 L apart (a card or field within 3 of its parent reads as flat); dark wells sit at least 4.5 below what holds them; field borders clear 3:1 against the card (WCAG 1.4.11).
Inks follow the planes: Hospitality's dark accent text (`#b2dbc2`) and dark destructive red (`0 80% 88%`) are lighter than the canonical ones so selected text on a tint and error text on the popover keep 4.5:1.
The other named themes keep a flat ladder until each is tuned: raised levels paint `--hsl-card` and a field in a nested card takes the well of a field in a card. The test lists every named theme with its own planes, so a new one cannot inherit the spine's indigo raised planes by accident.

### Ink

Titles and body take the primary ink; the muted ink is for metadata only. Hierarchy comes from ink and weight, not from shrinking text.
`palette.mjs` solves the ladder on every plane of a theme: primary is the strongest neutral at or under the 15.9:1 reading ceiling (and never weaker than the 9:1 floor it replaced), muted and dim sit just over the 4.5:1 floor a 1.2:1 tier apart, and secondary sits halfway between primary and muted as a ratio.

| Ink | Light | on page / card | Dark | on overlay / page |
| --- | --- | ---: | --- | ---: |
| primary `--hsl-foreground` | `#232323` | 13.6 / 15.7 | `#e6e6e6` | 10.4 / 15.8 |
| secondary `--text-secondary` | `#414141` | 8.8 / 10.2 | `#c7c7c7` | 7.7 / 11.6 |
| muted `--hsl-muted-foreground` | `#5d5d5d` | 5.7 / 6.6 | `#ababab` | 5.7 / 8.6 |
| dim `--text-dim` | `#6b6b6b` | 4.6 / 5.3 | `#9a9a9a` | 4.6 / 7.0 |

Primary against muted is 2.39:1 in light and 1.84:1 in dark (both were 1.60:1 when primary was `#3f3f3f` and `#d7d7d7`). Dim is for placeholders and disabled text; on a hovered or selected row, metadata takes the muted ink.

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

- Selection is neutral for navigation and rows: the current page, the open row and an active tab take `--state-selected` and the primary ink. The accent marks only a chosen value, the primary action, focus, links in prose and live status.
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
| `SelectItem`, `DropdownMenuItem` / `CheckboxItem` / `RadioItem` / `SubTrigger` | `ixRow` (the state layer; a checked item keeps the accent tint) |
| `SelectContent`, `DropdownMenuContent`, `PopoverContent`, `ContextMenuContent` | `bg-popover`, `--shadow-overlay` |
| `Card` | `data-slot="card"` + `--edge-highlight`, `--shadow-card`; `hover` or `interactive` adds `ixControl` |
| `CardDescription` | `line-clamp-2` as a guard; short copy is the fix |
| `SegmentedControl` row | well track; items `ixControlSoft` with a raised thumb and accent text for the chosen value |
| `SegmentedControl` tabs, `TabsTrigger` underline | `ixTabUnderline` on the trigger, `ixTabBar` on the label |
| `TabsTrigger` default | a raised thumb on the track |
| `TabsTrigger` pills | `ixControlSoft` + `ixSelected` |
| `Slider` | `scale="log"` and `marks` for ranges that span orders of magnitude (a budget of $1 to $100) |

A product list row (sidebar nav, conversation rows, table rows) uses `ixRow` + `ixSelected` with `aria-current="page"` on the current item: a neutral selected layer, never an accent box.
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
